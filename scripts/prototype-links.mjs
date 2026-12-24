#!/usr/bin/env node
/**
 * Where is the prototype? — one command that answers it from configuration, and that the
 * session hooks call so the answer arrives unasked.
 *
 *   node scripts/prototype-links.mjs links  [--branch <name>] [--wait] [--json]
 *   node scripts/prototype-links.mjs status [--online] [--json]
 *   node scripts/prototype-links.mjs --hook <Event>      # Claude Code hooks; JSON on stdin
 *
 * WHY ONE GENERIC SCRIPT. Which prototype a branch is, what its addresses are and whether a
 * prototype has gone stale are the same questions in every project; only the answers differ,
 * and those are the project's `prototypeFlow` block in .dev-standards.json plus the manifests
 * in its prototype directory (skills/prototype-flow/references/manifest.md). Nothing about a
 * project, a label, a step or a hostname is written here: step names are only ever looked up
 * by iterating `prototypeFlow.steps`, and the two defaults (`prototype`, `proto/`) live in
 * lib/config.mjs.
 *
 * OFFLINE UNLESS ASKED. `status` and `links` without `--wait` touch only the working tree and
 * git; `status --online` and `links --wait` call `gh` (and `git ls-remote`). `--hook` never
 * calls the network except for the one case that is its purpose: following a deploy after a
 * `git push`.
 *
 * A HOOK NEVER FAILS AND NEVER BLOCKS A COMMAND. `--hook` always exits 0 and prints either
 * nothing or one line of JSON: no config, mode `none`, a malformed block, an unknown event,
 * any thrown error — silence. (`links` and `status` are the opposite: they refuse a missing
 * `prototypeFlow` by name.) The single exception to "prints additionalContext" is `Stop`,
 * whose documented way to continue a turn is `{"decision":"block","reason":…}`.
 *
 * STATE for the hooks (the last upstream commit seen per branch, a once-per-session marker,
 * "this turn touched prototype files") lives in the git directory, in `prototype-links/`,
 * never in the work tree — nothing here may leave files behind in a vendored directory.
 *
 * Standard library only; imports ./lib/config.mjs by relative path (scripts/ is one unit).
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import { prototypeFlowConfig } from './lib/config.mjs';

const TOOL_DIR = 'prototype-links';
const HOOK_WAIT_MS = 15 * 60 * 1000;   // an async hook may take minutes; beyond this it says where to look
const LINKS_WAIT_MS = 15 * 60 * 1000;
const START_GRACE_MS = 60 * 1000;      // a run for the pushed commit takes a moment to appear
const MAX_CONTEXT = 1500;              // injected into a model's context on every match: keep it short
const MAX_FILES = 8;                   // files listed in a deletion note; the rest is "+N more"
const MAX_SESSIONS = 50;               // state entries kept per repository

export const USAGE = [
  'Usage: node scripts/prototype-links.mjs <command>',
  '  links  [--branch <name>] [--wait] [--json]   addresses of the current (or named) branch\'s prototype',
  '  status [--online] [--json]                   every prototype: owner, item, age, flags (oldest first)',
  '  --hook <Event>                               for Claude Code hooks: reads the hook JSON on stdin',
].join('\n');

// ── processes ────────────────────────────────────────────────────────────────
// Everything that spawns git or gh goes through here, so tests can put a stub `gh` first on
// PATH and read back what was asked.
export function exec(cmd, args, { cwd, input } = {}) {
  const r = spawnSync(cmd, args, { cwd, input, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (r.error) return { ok: false, status: null, out: '', err: r.error.code === 'ENOENT' ? `${cmd}: command not found` : r.error.message };
  return { ok: r.status === 0, status: r.status, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}

const git = (args, cwd) => exec('git', args, { cwd });

/** `gh … --json` → parsed. Throws with gh's own message so callers can say what failed. */
export function ghJson(args, cwd) {
  const r = exec('gh', args, { cwd });
  if (!r.ok) throw new Error(r.err || `gh ${args.slice(0, 2).join(' ')} failed`);
  return JSON.parse(r.out || 'null');
}

export function repoRoot(cwd) {
  const r = git(['rev-parse', '--show-toplevel'], cwd);
  if (!r.ok) throw new Error('not inside a git work tree');
  return r.out;
}

export function currentBranch(root) {
  const r = git(['rev-parse', '--abbrev-ref', 'HEAD'], root);
  return r.ok ? r.out : 'HEAD';
}

/** The default branch: origin's HEAD when known, else the first of main/master that exists. */
export function defaultBranchOf(root) {
  const r = git(['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'], root);
  if (r.ok && r.out.includes('/')) return r.out.slice(r.out.indexOf('/') + 1);
  for (const b of ['main', 'master']) if (git(['rev-parse', '--verify', '-q', `refs/heads/${b}`], root).ok) return b;
  return null;
}

/**
 * The repository the code lives in, as `owner/name`, read from origin's address — or null
 * when origin is missing or is not a GitHub address. Pull requests belong to this
 * repository, which is not always the tracker (`issueFlow.repo`).
 */
export function codeRepoFrom(remoteUrl) {
  const m = /github\.com[:/]([^/\s]+\/[^/\s]+?)(?:\.git)?\/?$/.exec(remoteUrl || '');
  return m ? m[1] : null;
}

/** The config with `codeRepo` filled in from the work tree. Local git only. */
function withCodeRepo(cfg, root) {
  const r = git(['remote', 'get-url', 'origin'], root);
  return { ...cfg, codeRepo: r.ok ? codeRepoFrom(r.out) : null };
}

// ── manifests ────────────────────────────────────────────────────────────────
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/** Why a parsed manifest is unusable, or null. The required fields are the manifest.md table. */
export function manifestProblem(m) {
  if (!isObject(m)) return 'not a JSON object';
  for (const k of ['slug', 'title', 'owner', 'created']) if (!isText(m[k])) return `missing or empty field: ${k}`;
  if (!(Number.isInteger(m.item) && m.item > 0) && !/^\d+$/.test(String(m.item))) return 'missing or invalid field: item';
  if (!Array.isArray(m.files) || !m.files.every((f) => typeof f === 'string')) return 'missing or invalid field: files';
  if (!isObject(m.shadows) || !Object.values(m.shadows).every((v) => typeof v === 'string')) return 'missing or invalid field: shadows';
  return null;
}

/** Every `*.json` in the manifests directory: `{ manifests: [valid…], unreadable: [{slug, file, reason}…] }`. */
export function readManifests(root, cfg) {
  const manifests = [], unreadable = [];
  const dir = join(root, cfg.manifests);
  if (!existsSync(dir)) return { manifests, unreadable };
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const file = posix.join(cfg.manifests, name);
    let parsed;
    try { parsed = JSON.parse(readFileSync(join(dir, name), 'utf8')); }
    catch { unreadable.push({ slug: name.slice(0, -5), file, reason: 'does not parse as JSON' }); continue; }
    const reason = manifestProblem(parsed);
    if (reason) unreadable.push({ slug: isText(parsed?.slug) ? parsed.slug : name.slice(0, -5), file, reason });
    else manifests.push({ ...parsed, item: Number(parsed.item), file });
  }
  return { manifests, unreadable };
}

/**
 * A shadow key as a path from the repository root. Keys are such paths already, unless the
 * project states `shadowsUnder` — the product directory its manifests key shadows from.
 */
export const productPath = (key, shadowsUnder) => (shadowsUnder ? posix.join(shadowsUnder, key) : key);

/**
 * The recorded-vs-actual comparison for one manifest. `hashObject(path)` → id or null (file
 * gone). What it reports are paths from the repository root, whatever the keys are rooted at.
 */
export function checkManifest(m, { root, shadowsUnder = null, hashObject = (p) => gitHash(root, p), exists = (p) => existsSync(join(root, p)) }) {
  const stale = [], gone = [], missing = [];
  for (const [key, recorded] of Object.entries(m.shadows)) {
    const product = productPath(key, shadowsUnder);
    const now = hashObject(product);
    if (now === null) gone.push(product);
    else if (now !== recorded) stale.push(product);
  }
  for (const f of m.files) if (!exists(f)) missing.push(f);
  return { stale, gone, missing };
}

function gitHash(root, path) {
  if (!existsSync(join(root, path))) return null;
  const r = git(['hash-object', '--', path], root);
  return r.ok ? r.out : null;
}

export function ageDays(created, now = Date.now()) {
  const t = Date.parse(created);
  return Number.isNaN(t) ? null : Math.max(0, Math.floor((now - t) / 86400000));
}

// ── which prototype a branch is ──────────────────────────────────────────────
/**
 * `kind`: `prefix` (the branch IS the prototype's, slug from the name), `item` (the branch is
 * NAMED FOR the item of an existing prototype — that says nothing about whether it builds the
 * prototype or implements the item; the session tells that from the item's step), `default`
 * (the master prototype), `ambiguous` (named for the items of several prototypes — no
 * answer, with the candidates), `none`.
 *
 * The item number counts only as the LEADING token of the branch name or of one of its path
 * segments (`14-top`, `fix/14-top`, `feature/14_top`, `14`): a number anywhere else is a
 * date, a version or another item (`release-2026-12-23`, `foo-14.2.0`, `fix/14-follow-up-to-12`).
 */
export function whichPrototype(branch, { cfg, manifests, defaultBranch, unreadable = [] }) {
  if (branch && branch.startsWith(cfg.branchPrefix) && branch.length > cfg.branchPrefix.length) {
    const slug = branch.slice(cfg.branchPrefix.length);
    const manifest = manifests.find((m) => m.slug === slug) || null;
    // A manifest that is there but cannot be used is not "no manifest yet": say which and why.
    const broken = manifest ? null : unreadable.find((u) => u.slug === slug) || null;
    return { kind: 'prefix', slug, manifest, ...(broken ? { unreadable: { file: broken.file, reason: broken.reason } } : {}) };
  }
  if (branch && defaultBranch && branch === defaultBranch) return { kind: 'default', slug: null, manifest: null };
  const leading = new Set((branch || '').split('/').map((seg) => /^(\d+)(?:$|[-_])/.exec(seg)?.[1]).filter(Boolean).map(Number));
  const hits = manifests.filter((m) => leading.has(m.item));
  if (hits.length === 1) return { kind: 'item', slug: hits[0].slug, manifest: hits[0] };
  if (hits.length > 1) return { kind: 'ambiguous', slug: null, manifest: null, candidates: hits.map((m) => m.slug) };
  return { kind: 'none', slug: null, manifest: null };
}

// ── links ────────────────────────────────────────────────────────────────────
const fill = (tpl, slug) => tpl.replaceAll('{slug}', slug);

function joinUrl(base, tail) {
  if (!tail) return null;
  return base.replace(/\/+$/, '') + (tail.startsWith('/') ? tail : `/${tail}`);
}

/** The addresses for a resolved branch. Absent things are absent keys. Pure. */
export function buildLinks({ cfg, branch, which }) {
  const out = { branch, kind: which.kind };
  if (which.kind === 'none') return out;
  if (which.kind === 'ambiguous') { out.candidates = which.candidates; return out; }
  if (which.unreadable) out.unreadable = which.unreadable;
  const hosted = cfg.mode === 'hosted' ? cfg.hosted : null;
  if (which.kind === 'default') {
    // The script never invents a slug: the master's address is what the project states.
    if (cfg.localUrl && !cfg.localUrl.includes('{slug}')) out.local = cfg.localUrl;
    if (hosted?.master) out.master = hosted.master;
    else if (hosted) out.noMaster = true;
  } else {
    out.slug = which.slug;
    if (which.manifest) { out.title = which.manifest.title; out.item = which.manifest.item; }
    if (cfg.localUrl) out.local = fill(cfg.localUrl, which.slug);
    if (hosted?.url) {
      out.hosted = fill(hosted.url, which.slug);
      const entry = joinUrl(out.hosted, hosted.entry);
      if (entry && entry !== out.hosted) out.entry = entry;
    }
    if (hosted?.master) out.master = hosted.master;
    if (cfg.repo) {
      if (out.item) out.itemUrl = `https://github.com/${cfg.repo}/issues/${out.item}`;
    }
    // The pull request lives with the code: origin's repository where it can be read, the
    // tracker's otherwise (the two are the same repository in most projects).
    const prRepo = cfg.codeRepo || cfg.repo;
    if (prRepo) {
      out.pullRequest = `https://github.com/${prRepo}/pulls?q=${encodeURIComponent(`is:pr head:${branch}`)}`;
      out.pullRequestIsSearch = true;
    }
  }
  if (cfg.board) out.board = cfg.board;
  // How it is run is part of where it is: in local mode it is the only address there is.
  if (cfg.commands?.serve) out.run = cfg.commands.serve;
  return out;
}

const LABELS = [['local', 'local'], ['run', 'run'], ['hosted', 'hosted'], ['entry', 'entry page'], ['master', 'master'],
  ['itemUrl', 'item'], ['pullRequest', 'pull request'], ['board', 'board']];

export function renderLinks(l) {
  if (l.kind === 'none') return `No prototype for branch ${l.branch}.`;
  if (l.kind === 'ambiguous') return `Branch ${l.branch} is named for more than one prototype (${l.candidates.join(', ')}) — pass --branch <name>, or use a branch with the prototype prefix, to decide.`;
  const head = l.slug
    ? `Prototype ${l.slug}${l.title ? ` — ${l.title}` : ''}  (branch ${l.branch}${l.kind === 'item' ? ', named for its item' : ''})`
    : `Master prototype  (branch ${l.branch})`;
  const rows = LABELS.filter(([k]) => l[k]).map(([k, label]) => [label, `${l[k]}${k === 'pullRequest' && l.pullRequestIsSearch ? '  (search)' : ''}`]);
  const w = Math.max(0, ...rows.map(([label]) => label.length));
  const note = l.noMaster ? ['  no master address — state prototypeFlow.hosted.master'] : [];
  if (l.unreadable) note.push(`  its manifest ${l.unreadable.file} cannot be read — ${l.unreadable.reason}`);
  return [head, ...rows.map(([label, v]) => `  ${label.padEnd(w)}  ${v}`), ...note].join('\n');
}

/** Compact lines for hook context: only addresses worth acting on. */
function hookLines(l) {
  return [['local', 'local'], ['hosted', 'hosted'], ['entry', 'entry'], ['master', 'master'], ['itemUrl', 'item']]
    .filter(([k]) => l[k]).map(([k, label]) => `  ${label}: ${l[k]}`);
}

// ── following a deploy ───────────────────────────────────────────────────────
const sleepReal = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Poll the newest run of `workflow` for `branch` until it completes.
 * Resolves `{ state: 'deployed' | 'failed' | 'timeout' | 'norun', run?, failing? }`; never rejects
 * on a failed run (it reports it) — only `gh` itself failing throws.
 * `gh(args)` → parsed JSON; `sleep` and `now` are injectable so no test waits for real.
 */
export async function waitForDeploy({ gh, branch, workflow, expectedSha = null, sleep = sleepReal, now = Date.now,
  timeoutMs = LINKS_WAIT_MS, emptyGraceMs = 0, staleGraceMs = START_GRACE_MS, intervalMs = 3000, maxIntervalMs = 15000, onProgress = () => {} }) {
  // No -R: runs belong to the repository the command runs in, not to the tracker (issueFlow.repo).
  const R = [];
  const start = now();
  let interval = intervalMs;
  let announced = null;
  for (;;) {
    const runs = gh(['run', 'list', ...R, '--workflow', workflow, '--branch', branch, '--limit', '1',
      '--json', 'databaseId,status,conclusion,url,headSha']) || [];
    const run = runs[0];
    const elapsed = now() - start;
    const foreign = run && expectedSha && run.headSha && run.headSha !== expectedSha;
    if (!run && elapsed >= emptyGraceMs) return { state: 'norun' };
    if (foreign && elapsed >= staleGraceMs) return { state: 'norun', note: 'the newest run is for a different commit' };
    if (run && !foreign) {
      if (announced !== run.databaseId) { announced = run.databaseId; onProgress(`following run ${run.url}`); }
      if (run.status === 'completed') {
        if (run.conclusion === 'success') return { state: 'deployed', run };
        return { state: 'failed', run, failing: failingStep(gh, R, run) };
      }
    }
    if (elapsed >= timeoutMs) return { state: 'timeout', run: run && !foreign ? run : null };
    await sleep(interval);
    interval = Math.min(Math.round(interval * 1.5), maxIntervalMs);
  }
}

/** `waitForDeploy`, except that a `gh` that cannot be asked is an answer ("unknown"), not a crash. */
async function followDeploy(opts) {
  try { return await waitForDeploy(opts); }
  catch (e) { return { state: 'unknown', note: String(e.message || e).split('\n')[0] }; }
}

function failingStep(gh, R, run) {
  try {
    const v = gh(['run', 'view', String(run.databaseId), ...R, '--json', 'jobs']);
    const bad = (x) => ['failure', 'timed_out', 'cancelled', 'startup_failure'].includes(x.conclusion);
    const job = (v?.jobs || []).find(bad);
    if (!job) return null;
    const step = (job.steps || []).find(bad);
    return { job: job.name, step: step ? step.name : null };
  } catch { return null; }
}

/** One short paragraph for a deploy result. */
export function describeDeploy(result, { links, cfg, branch }) {
  const addr = hookLines(links).join('\n');
  switch (result.state) {
    case 'deployed': return `Deployed ${branch}.\n${addr}`;
    case 'failed': {
      const f = result.failing;
      const where = f ? `job "${f.job}"${f.step ? `, step "${f.step}"` : ''}` : 'a job (see the run)';
      return `Deploy of ${branch} failed at ${where}.\n  run: ${result.run?.url || '(unknown)'}`;
    }
    // gh missing, signed out or offline: the addresses are still true, the result is not known.
    case 'unknown': return `The deploy of ${branch} could not be followed (${result.note || 'gh failed'}) — its result is not known. Where it is once deployed:\n${addr}`;
    case 'timeout': return `Deploy of ${branch} was still running when the wait ended. Look at ${result.run?.url
      || 'the repository\'s Actions tab'}, then run links --wait.`;
    default: return `No run of ${cfg.hosted?.workflow || 'the hosted workflow'} found for ${branch}${result.note ? ` (${result.note})` : ''} — check the Actions tab, then run links --wait.`;
  }
}

// ── hooks ────────────────────────────────────────────────────────────────────
/** Does this shell command really run `git push`? Quoted text is blanked; separators split segments. */
export function isGitPush(command) {
  if (typeof command !== 'string') return false;
  const bare = command.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  return bare.split(/&&|\|\||[;|\n]/).some((seg) =>
    /^\s*(?:\w+=\S*\s+)*git\s+(?:(?:-C|-c)\s+\S+\s+|--\S+\s+)*push(?:\s|$)/.test(seg));
}

/** A `git push` that publishes a branch: not --dry-run, not a deletion (`--delete`, `:branch`), not tags alone. */
export function isDeployingPush(command) {
  if (!isGitPush(command)) return false;
  const bare = command.replace(/"(?:[^"\\]|\\.)*"|'[^']*'/g, '""');
  return bare.split(/&&|\|\||[;|\n]/).some((seg) => {
    const m = /^\s*(?:\w+=\S*\s+)*git\s+(?:(?:-C|-c)\s+\S+\s+|--\S+\s+)*push(?:\s+(.*))?$/.exec(seg);
    if (!m) return false;
    const tokens = (m[1] || '').split(/\s+/).filter(Boolean);
    const flags = tokens.filter((t) => t.startsWith('-'));
    if (flags.some((f) => f === '--dry-run' || f === '-n' || f === '--delete' || f === '-d')) return false;
    const positional = tokens.filter((t) => !t.startsWith('-'));
    if (positional.slice(1).some((r) => r.startsWith(':'))) return false;
    if (flags.includes('--tags') && positional.length <= 1) return false;
    return true;
  });
}

export const emptyState = () => ({ upstream: {}, sessions: {} });

const insidePrototypeDirs = (rel, cfg) => [cfg.dir, cfg.manifests].some((d) => rel === d || rel.startsWith(`${d}/`));

/** The product-path → overlay-copy guess: the longest suffix of the product path that exists under `dir`. */
export function overlayCopy(root, cfg, product) {
  const segs = product.split('/');
  for (let i = 0; i < segs.length; i++) {
    const cand = posix.join(cfg.dir, ...segs.slice(i));
    if (existsSync(join(root, cand))) return cand;
  }
  return null;
}

/**
 * The decision for one hook event, pure given its inputs.
 *   input — the hook's stdin JSON; cfg — prototypeFlowConfig(); facts — what git said:
 *   { root, branch, defaultBranch, manifests, unreadable, upstream, now, state, scriptPath, staleOf(m), overlayOf(path), realpath(p) }
 * Returns { context?, block?, state, follow? }: `follow` asks the caller to follow a deploy
 * (a network wait) and turn the result into the context itself.
 */
export function hookDecision(event, { input, cfg, facts }) {
  const state = structuredClone(facts.state || emptyState());
  const res = { state };
  const which = whichPrototype(facts.branch, { cfg, manifests: facts.manifests, defaultBranch: facts.defaultBranch, unreadable: facts.unreadable });
  const links = buildLinks({ cfg, branch: facts.branch, which });
  const sid = input?.session_id || 'unknown';
  const session = () => {
    const s = state.sessions[sid] || { warned: false, touched: false };
    delete state.sessions[sid]; // re-insert last, so pruning drops the oldest
    state.sessions[sid] = s;
    return s;
  };
  // A branch named for several prototypes has no answer: hooks say nothing about it.
  const quiet = which.kind === 'ambiguous';

  switch (event) {
    case 'SessionStart': {
      if (quiet) break;
      const m = which.manifest;
      const age = m ? ageDays(m.created, facts.now) : null;
      const who = m ? `${m.title} (item #${m.item}, owner ${m.owner}${age === null ? '' : `, ${age} day${age === 1 ? '' : 's'} old`})` : null;
      const stale = m ? (facts.staleOf?.(m) || []) : [];
      const staleLine = `Stale shadows (the product file changed since the copy): ${stale.join(', ')}.`;
      if (which.kind === 'prefix') {
        const lines = [`This branch is the prototype "${which.slug}"${m ? ` — ${who}` : which.unreadable ? ` (its manifest ${which.unreadable.file} cannot be read — ${which.unreadable.reason})` : ' (no manifest yet)'}.`, ...hookLines(links)];
        if (cfg.commands.serve) lines.push(`  run: ${cfg.commands.serve}`);
        if (stale.length) lines.push(staleLine);
        lines.push('A turn that creates or changes the prototype ends with these links.');
        res.context = capLines(lines);
      } else if (which.kind === 'item' && m) {
        const lines = [`This branch is named for item #${m.item}, which has the prototype "${m.slug}" — ${who.replace(`item #${m.item}, `, '')}.`, ...hookLines(links)];
        if (cfg.commands.serve) lines.push(`  run: ${cfg.commands.serve}`);
        if (stale.length) lines.push(staleLine);
        const files = [...m.files];
        for (const p of Object.keys(m.shadows).map((k) => productPath(k, cfg.shadowsUnder))) files.push(facts.overlayOf?.(p) || `${cfg.dir}/… (overlay copy of ${p})`);
        const shown = files.slice(0, MAX_FILES).join(', ');
        const more = files.length > MAX_FILES ? `, +${files.length - MAX_FILES} more — see ${m.file}` : '';
        lines.push(`If this branch implements the item, the implementing change deletes the prototype's files${cfg.commands.remove ? ` (remove with: ${cfg.commands.remove}, slug ${m.slug})` : ''}:`);
        lines.push(`  ${shown}${more}`);
        res.context = capLines(lines);
      }
      break;
    }
    case 'PostToolUse': {
      if (quiet) break;
      const tool = input?.tool_name;
      if (tool === 'Bash') {
        if (!isDeployingPush(input?.tool_input?.command)) break;
        if (which.kind === 'none') break;
        if (facts.upstream) state.upstream[facts.branch] = facts.upstream; // the next prompt must not announce this push again
        if (cfg.mode === 'local' || !cfg.hosted?.workflow) {
          res.context = `Pushed ${facts.branch}.\n${hookLines(links).join('\n')}`;
        } else if (which.kind === 'prefix' || which.kind === 'default') {
          res.follow = { branch: facts.branch };
        }
      } else if (tool === 'Edit' || tool === 'Write') {
        const file = input?.tool_input?.file_path;
        if (typeof file !== 'string') break;
        const abs = isAbsolute(file) ? file : resolve(input?.cwd || facts.root, file);
        const rel = relative(facts.root, facts.realpath ? facts.realpath(abs) : abs).split(sep).join('/');
        if (rel === '' || rel.startsWith('..')) break;
        const inside = insidePrototypeDirs(rel, cfg);
        const s = session();
        if (inside && (which.kind === 'prefix' || which.kind === 'item')) s.touched = true;
        let warning = null;
        if (which.kind === 'prefix' && !inside) {
          warning = `Warning: you are on the prototype branch ${facts.branch} and edited ${rel}, outside ${cfg.dir}/. Product code changes on a prototype's branch are not built — they belong to the implementing change. This is a warning, not a refusal, and it is shown once per session.`;
        } else if (which.kind === 'none' && inside && cfg.mode === 'hosted') {
          // Hosted only: in local mode a prototype is built on a branch named for its item, and its first
          // file is written before its manifest exists — the branch cannot be told from an unrelated one.
          warning = `Warning: you edited ${rel} inside ${cfg.dir}/ on ${facts.branch}, which is not a prototype's branch, the default branch or a branch named for a prototype's item. Prototype files belong on a prototype's branch. This is a warning, not a refusal, and it is shown once per session.`;
        }
        if (warning && !s.warned) { s.warned = true; res.context = warning; }
      }
      break;
    }
    case 'UserPromptSubmit': {
      if (!facts.upstream) break;
      const prev = state.upstream[facts.branch];
      state.upstream[facts.branch] = facts.upstream;
      if (prev === undefined || prev === facts.upstream) break;
      const deploys = cfg.mode === 'hosted' && (which.kind === 'prefix' || which.kind === 'default');
      const watched = which.kind === 'prefix' || (cfg.mode === 'local' && which.kind === 'item') || deploys;
      if (!watched) break;
      const lines = [`The branch ${facts.branch} was pushed since the last message (its upstream moved).`, ...hookLines(links)];
      if (cfg.mode === 'hosted' && cfg.hosted?.workflow) lines.push(`Follow the deploy: node ${facts.scriptPath} links --wait`);
      res.context = lines.join('\n');
      break;
    }
    case 'Stop': {
      const s = session();
      const touched = s.touched;
      s.touched = false;
      // No manifest at Stop time: the prototype is gone (the implementing change removed it) or not made yet.
      if (input?.stop_hook_active || !touched || quiet || !which.manifest) break;
      // On a branch named for the item nothing hosted is owed — only the local address.
      const own = which.kind === 'item' ? { ...links, hosted: undefined, entry: undefined, master: undefined } : links;
      const addresses = [own.local, own.hosted, own.entry, cfg.commands.serve].filter(Boolean);
      if (!addresses.length) break;
      const said = typeof input?.last_assistant_message === 'string' ? input.last_assistant_message : '';
      const bare = (a) => a.replace(/\/+$/, '');
      if (addresses.some((a) => said.includes(bare(a)))) break;
      res.block = capLines([`This turn changed the prototype "${which.slug}" but the closing message does not say where to see it. End the reply with:`,
        ...hookLines(own), ...(cfg.commands.serve ? [`  run: ${cfg.commands.serve}`] : [])]);
      break;
    }
    default: break;
  }
  return res;
}

/** Join lines under the overall cap, dropping whole lines from the end — never cutting one in the middle. */
export function capLines(lines, max = MAX_CONTEXT) {
  const kept = [...lines];
  while (kept.length > 1 && kept.join('\n').length > max) kept.pop();
  const text = kept.join('\n');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/** realpath of a path that may not exist yet: resolve the nearest existing ancestor (git reports the real root; a tool may not). */
function realish(p) {
  try { return realpathSync(p); } catch { /* not there yet */ }
  const up = dirname(p);
  return up === p ? p : join(realish(up), basename(p));
}

function stateFile(root) {
  const g = git(['rev-parse', '--absolute-git-dir'], root);
  if (!g.ok) throw new Error('no git directory');
  return join(g.out, TOOL_DIR, 'state.json');
}

function loadState(file) {
  try {
    const s = JSON.parse(readFileSync(file, 'utf8'));
    return { upstream: isObject(s.upstream) ? s.upstream : {}, sessions: isObject(s.sessions) ? s.sessions : {} };
  } catch { return emptyState(); }
}

function saveState(file, state) {
  const keys = Object.keys(state.sessions);
  for (const k of keys.slice(0, Math.max(0, keys.length - MAX_SESSIONS))) delete state.sessions[k];
  mkdirSync(join(file, '..'), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(state));
  renameSync(tmp, file);
}

const stdout = (obj) => process.stdout.write(`${JSON.stringify(obj)}\n`);

async function runHook(event, { stdin }) {
  const input = JSON.parse(stdin || '{}');
  const root = repoRoot(input.cwd || process.cwd());
  const cfg = withCodeRepo(prototypeFlowConfig(root), root);
  if (cfg.mode === 'none') return;
  const branch = currentBranch(root);
  const { manifests, unreadable } = readManifests(root, cfg);
  const file = stateFile(root);
  const up = git(['rev-parse', '--verify', '-q', `${branch}@{upstream}`], root);
  const scriptPath = relative(root, realpathSync(fileURLToPath(import.meta.url))).split(sep).join('/');
  const facts = {
    root, branch, defaultBranch: defaultBranchOf(root), manifests, unreadable,
    upstream: (event === 'UserPromptSubmit' || (event === 'PostToolUse' && input.tool_name === 'Bash')) && up.ok ? up.out : null,
    now: Date.now(),
    state: loadState(file), scriptPath,
    staleOf: (m) => checkManifest(m, { root, shadowsUnder: cfg.shadowsUnder }).stale,
    overlayOf: (p) => overlayCopy(root, cfg, p),
    realpath: realish,
  };
  const d = hookDecision(event, { input, cfg, facts });
  saveState(file, d.state);
  if (d.block) { stdout({ decision: 'block', reason: d.block }); return; }
  let context = d.context;
  if (d.follow) {
    const which = whichPrototype(branch, { cfg, manifests, defaultBranch: facts.defaultBranch, unreadable });
    const links = buildLinks({ cfg, branch, which });
    const sha = git(['rev-parse', 'HEAD'], root);
    const result = await followDeploy({ gh: (a) => ghJson(a, root), branch, workflow: cfg.hosted.workflow,
      expectedSha: sha.ok ? sha.out : null, timeoutMs: HOOK_WAIT_MS, emptyGraceMs: START_GRACE_MS });
    context = describeDeploy(result, { links, cfg, branch });
  }
  if (context) stdout({ hookSpecificOutput: { hookEventName: event, additionalContext: capLines(context.split('\n')) } });
}

// ── commands ─────────────────────────────────────────────────────────────────
function resolveBranch(root, cfg, branch) {
  const { manifests, unreadable } = readManifests(root, cfg);
  const defaultBranch = defaultBranchOf(root);
  return { which: whichPrototype(branch, { cfg, manifests, defaultBranch, unreadable }), manifests, defaultBranch };
}

/** Reject what the command does not know; a typo must not silently become a default. */
function checkArgs(cmd, args, flags, withValue = []) {
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (withValue.includes(a)) {
      if (args[i + 1] === undefined || args[i + 1].startsWith('--')) throw new Error(`${a} needs a value`);
      i++;
    } else if (!flags.includes(a)) throw new Error(`unknown argument for ${cmd}: ${a}\n${USAGE}`);
  }
}

async function cmdLinks(args, root) {
  checkArgs('links', args, ['--wait', '--json'], ['--branch']);
  const cfg = withCodeRepo(prototypeFlowConfig(root), root);
  const json = args.includes('--json');
  const wait = args.includes('--wait');
  const bi = args.indexOf('--branch');
  const branch = bi >= 0 ? args[bi + 1] : currentBranch(root);
  if (cfg.mode === 'none') {
    console.log(json ? JSON.stringify({ mode: 'none', reason: cfg.reason }) : `This project has no prototypes: ${cfg.reason}`);
    return 0;
  }
  const { which } = resolveBranch(root, cfg, branch);
  const links = buildLinks({ cfg, branch, which });
  if (!wait) { console.log(json ? JSON.stringify(links) : renderLinks(links)); return 0; }

  if (cfg.mode === 'local') {
    console.error('Local mode: there is no deploy to wait for.');
    console.log(json ? JSON.stringify(links) : renderLinks(links));
    return 0;
  }
  if (which.kind !== 'prefix' && which.kind !== 'default') {
    console.error(`Nothing to wait for: ${branch} is not a branch that deploys (a prototype's branch or the default branch).`);
    console.log(json ? JSON.stringify(links) : renderLinks(links));
    return 1;
  }
  if (!cfg.hosted?.workflow) throw new Error('prototypeFlow.hosted.workflow is not set — there is no run to follow');
  const sha = git(['rev-parse', '--verify', '-q', `refs/heads/${branch}`], root);
  const result = await followDeploy({ gh: (a) => ghJson(a, root), branch, workflow: cfg.hosted.workflow,
    expectedSha: sha.ok ? sha.out : null, onProgress: (m) => console.error(m) });
  if (which.kind === 'prefix') {
    try {
      const prs = ghJson(['pr', 'list', '--head', branch, '--state', 'all', '--limit', '1', '--json', 'url'], root);
      if (prs?.[0]?.url) { links.pullRequest = prs[0].url; delete links.pullRequestIsSearch; }
    } catch { /* keep the search address */ }
  }
  const ok = result.state === 'deployed';
  if (json) console.log(JSON.stringify({ ...result, ...links, deployed: ok }));
  else console.log(`${ok ? 'deployed' : describeDeploy(result, { links, cfg, branch })}\n${ok ? renderLinks(links) : ''}`.trimEnd());
  return ok ? 0 : 1;
}

function cmdStatus(args, root) {
  checkArgs('status', args, ['--online', '--json']);
  const cfg = withCodeRepo(prototypeFlowConfig(root), root);
  const json = args.includes('--json');
  const online = args.includes('--online');
  if (cfg.mode === 'none') {
    console.log(json ? JSON.stringify({ mode: 'none', reason: cfg.reason }) : `This project has no prototypes: ${cfg.reason}`);
    return 0;
  }
  const { manifests, unreadable } = readManifests(root, cfg);
  let labelsByItem = null;
  if (online) {
    if (!cfg.repo) console.error('--online: step needs issueFlow.repo in .dev-standards.json; steps are shown as "-".');
    else {
      try {
        labelsByItem = new Map(ghJson(['issue', 'list', '-R', cfg.repo, '--state', 'all', '--limit', '1000', '--json', 'number,labels'], root)
          .map((i) => [i.number, (i.labels || []).map((l) => l.name)]));
      } catch (e) { console.error(`--online: could not read the tracker (${e.message}); steps are shown as "?".`); labelsByItem = 'failed'; }
    }
  }
  const rows = manifests.map((m) => {
    const c = checkManifest(m, { root, shadowsUnder: cfg.shadowsUnder });
    const flags = [...(c.stale.length ? ['stale'] : []), ...(c.gone.length ? ['gone'] : []), ...(c.missing.length ? ['missing'] : [])];
    const row = { slug: m.slug, title: m.title, owner: m.owner, item: m.item, created: m.created, ageDays: ageDays(m.created), flags, details: c };
    if (online) {
      row.step = labelsByItem === 'failed' ? '?' : stepOf(cfg.steps, labelsByItem?.get(m.item));
      if (cfg.mode === 'hosted') {
        const r = git(['ls-remote', '--heads', 'origin', `refs/heads/${cfg.branchPrefix}${m.slug}`], root);
        if (!r.ok) row.flags.push('live?'); else if (r.out) row.flags.push('live');
      }
    }
    return row;
  });
  for (const u of unreadable) rows.push({ slug: u.slug, title: '', owner: '', item: null, created: null, ageDays: null, flags: ['unreadable'], details: { reason: u.reason, file: u.file } });
  rows.sort((a, b) => (a.ageDays === null) - (b.ageDays === null) || (b.ageDays ?? 0) - (a.ageDays ?? 0) || a.slug.localeCompare(b.slug));
  if (json) { console.log(JSON.stringify(rows)); return 0; }
  if (!rows.length) { console.log(`No prototypes in ${cfg.manifests}/.`); return 0; }
  const head = ['slug', 'title', 'owner', 'item', 'age', ...(online ? ['step'] : []), 'flags'];
  const body = rows.map((r) => [r.slug, r.title || '-', r.owner || '-', r.item ? `#${r.item}` : '-', r.ageDays === null ? '-' : `${r.ageDays}d`,
    ...(online ? [r.step ?? '-'] : []), r.flags.join(',') || '-']);
  const w = head.map((h, i) => Math.max(h.length, ...body.map((b) => b[i].length)));
  for (const line of [head, ...body]) console.log(line.map((c, i) => c.padEnd(w[i])).join('  ').trimEnd());
  for (const r of rows) {
    for (const [k, label] of [['stale', 'stale shadow'], ['gone', 'shadowed product file gone'], ['missing', 'claimed file missing']]) {
      for (const p of r.details[k] || []) console.log(`  ${r.slug}: ${label}: ${p}`);
    }
    if (r.details.reason) console.log(`  ${r.slug}: unreadable (${r.details.file}): ${r.details.reason}`);
  }
  return 0;
}

/** Look the item's labels up in the project's `steps` (label values); the first step that matches wins. */
export function stepOf(steps, labels) {
  if (!labels) return '-';
  for (const [key, label] of Object.entries(steps)) if (labels.includes(label)) return key;
  return '-';
}

export async function main(argv, { stdin = () => readFileSync(0, 'utf8'), cwd = process.cwd() } = {}) {
  const [cmd, ...rest] = argv;
  if (cmd === '--hook') {
    // Whatever happens, a hook exits 0 and writes only the documented JSON.
    try { await runHook(rest[0], { stdin: stdin() }); } catch { /* silence */ }
    return 0;
  }
  if (!cmd) { console.log(USAGE); return 0; }
  if (cmd !== 'links' && cmd !== 'status') { console.error(USAGE); return 1; }
  try {
    const root = repoRoot(cwd);
    return cmd === 'links' ? await cmdLinks(rest, root) : cmdStatus(rest, root);
  } catch (e) {
    console.error(e.message);
    return 1;
  }
}

let invoked = false;
try { invoked = process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { /* imported */ }
if (invoked) process.exitCode = await main(process.argv.slice(2));
