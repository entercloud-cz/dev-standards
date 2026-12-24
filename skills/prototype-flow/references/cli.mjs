#!/usr/bin/env node
/**
 * The project's one prototype command: create, run, look at, bring up to date, check and
 * remove a prototype. REFERENCE SKELETON from dev-standards' prototype-flow skill: copy it into
 * the prototype directory (conventionally prototype/, beside runtime.mjs) when a project adopts
 * the flow, adapt the ADAPT block below — from then on the copy is the project's own code and
 * nothing re-syncs it. Node >= 22, standard library only; git must be on the PATH.
 *
 * Listing prototypes and printing their addresses is NOT here — that is the vendored
 *   node scripts/prototype-links.mjs status | links
 * which reads the same manifests. This file reads `prototypeFlow.dir`, `manifests`,
 * `localUrl`, `branchPrefix` and `commands.serve` from .dev-standards.json when they are there
 * (a plain JSON read — it imports none of the vendored scripts) and otherwise uses the
 * conventional `prototype/`.
 *
 * WHAT IT KEEPS TRUE — the three rules of references/manifest.md
 *   1. Every file in the overlay (the prototype directory) is named by a manifest, and every
 *      manifest names only files that exist. `check` fails on exactly that, plus a malformed
 *      manifest and two prototypes answering one endpoint — each is a thing the prototype's own
 *      change did.
 *   2. A shadow records the content id of the product file it was copied from (`git
 *      hash-object`, so nobody types one). A STALE shadow is only ever a warning: the product
 *      moved, which is not the prototype's doing and not a reason to fail anyone's build.
 *      `rebase` merges it and records the new base in every manifest that claims the shadow.
 *   3. `remove` deletes exactly what one manifest claims, under the prototype directory only.
 *
 * ADAPT: the block below — and the `run` lines of each prototype's `examples` (see `look`).
 * Everything else is meant to be used as it stands; change it only when the project's reality
 * differs, and say why in a comment (this file is the project's now).
 *
 * `claim` is deliberately not a subcommand: `check` prints the exact line to add and the
 * manifest to add it to, and a manifest is one JSON array — attributing a file to a prototype
 * should be an edit someone reads in the diff, not a command that makes the check pass.
 *
 * `serve` IS THE PAGE-SHAPED STARTER. For a product that is not pages — a CLI, a library, a
 * module — `serve` is the wrong shape: what replaces it is the prototype's own entry point,
 * which registers the overlay's commands over the product's (references/local.md, "When there is
 * no screen"). Keep `new`, `check`, `rebase`, `remove` and `look`, drop `serve` and its
 * runtime.mjs, and let each example's `run` call that entry point instead.
 *
 * THE `examples` FIELD (a project-added manifest field; vendored tooling ignores it). `look`
 * cannot read the tracker offline, so the plan's examples are written into the manifest:
 *   "examples": [
 *     { "says": "an empty period shows the empty state", "run": "<command line>" },
 *     { "says": "refuses an unknown format",             "run": "curl -si \"$PROTOTYPE_URL/api/x\"" },
 *     { "says": "the print layout",                      "notShown": "needs a printer driver" }
 *   ]
 * For pages, `run` is whatever takes the screenshots (the project's browser check) or a request
 * that shows the answer; there is deliberately no browser driver here. `look` starts the runtime
 * by itself, on a free port, when a `run` mentions $PROTOTYPE_URL, and sets that variable.
 */

import { spawn, spawnSync } from 'node:child_process';
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync,
  rmSync, rmdirSync, statSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// ── ADAPT — what a project must state ─────────────────────────────────────────────────────
// The product tree the overlay lies over: a path from the repository root. A prototype file
// `<prototype dir>/a/b.html` stands over `<PRODUCT_DIR>/a/b.html`.
const PRODUCT_DIR = 'src';
// The port `serve` and `look` use unless --port, $PORT or prototypeFlow.localUrl says otherwise.
const PORT = 4173;
// The runtime's own files, as names inside the prototype directory. They are never claimed by a
// manifest, never served, and `new --shadow` refuses to shadow a product file onto one.
const OWN_FILES = ['cli.mjs', 'runtime.mjs'];
// Slugs that mean something else here (the master prototype, the names the hosting reserves).
// The names of OWN_FILES, without their extension, are added below.
const RESERVED_SLUGS = ['master'];
// The prototype's own fixtures: a directory inside the prototype directory. The runtime reads the
// same name (cli.mjs hands it over), so it is stated once, here.
const FIXTURES_DIRNAME = 'fixtures';
// ── end of ADAPT ─────────────────────────────────────────────────────────────────────────

const HERE = dirname(fileURLToPath(import.meta.url));
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,22}[a-z0-9]$/; // short: 2-24 characters; a branch name and a host label
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const ID_RE = /^[0-9a-f]{40}([0-9a-f]{24})?$/;
const LOOK_TIMEOUT_MS = 120_000;
const LOOK_MAX_LINES = 200; // a longer output is shortened, and the transcript says so
const LOOK_KEEP_HEAD = 150;
const LOOK_KEEP_TAIL = 30;
const LOOK_MAX_CHARS = 20_000;

const USAGE = `usage: node ${posix.join('<prototype dir>', 'cli.mjs')} <command> [options]

  new <slug> --item <n> [--title "…"] [--owner <name>] [--shadow <product-file>]…
                 create a prototype: its manifest, and a copy of each product file it changes
  serve [--port <n>] [--role <name>]
                 run the product with the prototype laid over it, on this machine
  look <slug> [--out <file>]
                 run the manifest's "examples" and write the look-list transcript
  rebase <product-file>
                 bring a stale shadow up to date (three-way merge, new base recorded)
  check          the manifest rules; fails only on what the prototype's own change broke
  remove <slug>  delete exactly the files one manifest claims, then the manifest

Listing prototypes and printing their addresses is not here:
  node scripts/prototype-links.mjs status | links

Exit codes: 0 done (a warning is still 0) · 1 refused, or check found a broken rule
            (rebase: also when conflicts were left in the file) · 2 usage error`;

const out = (s = '') => process.stdout.write(`${s}\n`);
const err = (s) => process.stderr.write(`${s}\n`);
class Refusal extends Error {}
class Usage extends Error {}
const refuse = (msg) => { throw new Refusal(msg); };

// ── the repository, the configuration, git ──────────────────────────────────────────────
const top = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: HERE, encoding: 'utf8' });
if (top.status !== 0) { err('prototype: this file must live in a git repository (git rev-parse failed) — the manifests are recorded against git content ids'); process.exit(1); }
const ROOT = realpathSync(top.stdout.trim());

const git = (args, { quiet = false, buffer = false } = {}) => {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: buffer ? 'buffer' : 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0 && !quiet) refuse(`git ${args.join(' ')} failed: ${String(r.stderr || r.stdout || '').trim()}`);
  return r.status === 0 ? (buffer ? r.stdout : r.stdout.trim()) : null;
};

/** A path from the repository root, written with "/" and holding no way out. */
function cleanRel(p, what) {
  const n = posix.normalize(String(p).replace(/\/+$/, ''));
  if (!p || posix.isAbsolute(n) || n === '..' || n.startsWith('../') || /[\\\0]/.test(n) || n === '.') {
    refuse(`${what} must be a path inside the repository, written with "/" (got ${JSON.stringify(p)})`);
  }
  return n;
}

const CONFIG = (() => {
  const file = join(ROOT, '.dev-standards.json');
  let block = {};
  if (existsSync(file)) {
    let json;
    try { json = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { refuse(`.dev-standards.json is not valid JSON (${e.message}) — fix it, this command reads where the prototypes live from it`); }
    if (json && typeof json.prototypeFlow === 'object' && json.prototypeFlow !== null) block = json.prototypeFlow;
  }
  const str = (v, d) => (typeof v === 'string' && v.trim() ? v.trim() : d);
  const dir = cleanRel(str(block.dir, 'prototype'), 'prototypeFlow.dir');
  return {
    dir,
    manifests: cleanRel(str(block.manifests, dir), 'prototypeFlow.manifests'),
    branchPrefix: str(block.branchPrefix, 'proto/'),
    localUrl: str(block.localUrl, null),
    serveCommand: block.commands && typeof block.commands === 'object' ? str(block.commands.serve, null) : null,
  };
})();
const DIR = CONFIG.dir;
const MANIFESTS = CONFIG.manifests;
const PRODUCT = cleanRel(PRODUCT_DIR, 'PRODUCT_DIR (the ADAPT block in cli.mjs)');
const OVERLAY_ABS = join(ROOT, DIR);
const RESERVED = [...RESERVED_SLUGS, ...OWN_FILES.map((f) => f.replace(/\.[^.]*$/, ''))];

const abs = (rel) => join(ROOT, ...rel.split('/'));
const toRel = (a) => relative(ROOT, a).split(sep).join('/');
const isInside = (parent, child) => child === parent || child.startsWith(`${parent}/`);
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
// `write` also stores the version in git's object database: a base is recorded so that `rebase` can
// read it back with `git cat-file`, and a product file edited but not yet committed would otherwise
// leave a base that exists nowhere. (Same id either way — it is what the vendored status recomputes.)
const idOf = (repoRel, write = false) => git(['hash-object', ...(write ? ['-w'] : []), '--', repoRel], { quiet: true });
const hasMarkers = (file) => { try { return /^(<{7}|>{7})( |$)/m.test(readFileSync(file, 'utf8')); } catch { return false; } };
const shortCommit = () => git(['rev-parse', '--short', 'HEAD'], { quiet: true }) || 'no-commit';
const branchName = () => git(['rev-parse', '--abbrev-ref', 'HEAD'], { quiet: true }) || '';

function parseArgs(argv, { lists = [], values = [] }) {
  const o = { _: [] };
  for (const l of lists) o[l] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (!lists.includes(k) && !values.includes(k)) throw new Usage(`unknown option ${a}`);
    const v = argv[++i];
    if (v === undefined || v.startsWith('--')) throw new Usage(`${a} needs a value`);
    if (lists.includes(k)) o[k].push(v); else o[k] = v;
  }
  return o;
}

// ── manifests ────────────────────────────────────────────────────────────────────────────
const manifestRel = (slug) => `${MANIFESTS}/${slug}.json`;
const isManifestPath = (rel) => posix.dirname(rel) === MANIFESTS && rel.endsWith('.json');
const ownPath = (rel) => OWN_FILES.some((f) => rel === `${DIR}/${f}`);
/** The overlay copy of a product file: <dir>/<path inside the product tree>. */
const overlayOf = (productRel) => `${DIR}/${productRel.slice(PRODUCT.length + 1)}`;

/** Every `*.json` in the manifests directory: [{ slug, rel, data, parseError }]. */
function loadManifests() {
  const dir = abs(MANIFESTS);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => {
    const rel = `${MANIFESTS}/${n}`;
    const slug = n.slice(0, -5);
    try { return { slug, rel, data: JSON.parse(readFileSync(join(dir, n), 'utf8')), parseError: null }; } catch (e) { return { slug, rel, data: null, parseError: e.message }; }
  });
}

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/** Shape problems of one manifest, as sentences. The fields are references/manifest.md's table. */
function shapeProblems(m, slug) {
  if (!isObj(m)) return ['is not a JSON object'];
  const p = [];
  if (m.slug !== slug) p.push(`"slug" is ${JSON.stringify(m.slug)} but the file is ${slug}.json — one name serves as the file name and the address`);
  if (!SLUG_RE.test(String(m.slug))) p.push('"slug" must be 2-24 lower-case letters, digits and dashes, not starting or ending with a dash');
  if (!isText(m.title)) p.push('"title" is missing — it is what a list of prototypes shows');
  if (!(Number.isInteger(m.item) && m.item > 0)) p.push('"item" must be the tracker item number (a positive integer)');
  if (!isText(m.owner)) p.push('"owner" is missing — it says whom to tell about a stale shadow');
  if (!(typeof m.created === 'string' && DATE_RE.test(m.created))) p.push('"created" must be a date, YYYY-MM-DD — it is how the prototype\'s age is shown');
  if (!Array.isArray(m.files) || !m.files.every(isText)) p.push('"files" must be a list of paths from the repository root (use [] for none)');
  if (!isObj(m.shadows) || !Object.values(m.shadows).every((v) => typeof v === 'string' && ID_RE.test(v))) p.push('"shadows" must map each product file to the content id it was copied from ({} for none) — `new --shadow` writes it, never type one');
  if (m.spec !== undefined && m.spec !== null && !isText(m.spec)) p.push('"spec" must be a path or null');
  if (m.answers !== undefined && !(Array.isArray(m.answers) && m.answers.every(isText))) p.push('"answers" must be a list of endpoints or commands');
  if (m.examples !== undefined) {
    if (!Array.isArray(m.examples)) p.push('"examples" must be a list');
    else {
      m.examples.forEach((e, i) => {
        const ok = isObj(e) && isText(e.says) && (isText(e.run) !== isText(e.notShown));
        if (!ok) p.push(`examples[${i}] must be {"says": "…", "run": "<command line>"} or {"says": "…", "notShown": "<reason>"}`);
      });
    }
  }
  return p;
}

/**
 * What one manifest claims: [{ path, kind: 'file'|'shadow', entry, problem }]. `path` is the
 * overlay file's path from the repository root; `problem` is set when the entry is not one a
 * prototype may claim (outside the prototype directory, a runtime file, a manifest…).
 */
function claimsOf(m) {
  const list = [];
  for (const f of Array.isArray(m.files) ? m.files : []) {
    if (!isText(f)) continue;
    const n = posix.normalize(f);
    let problem = null;
    if (/[\\\0]/.test(f) || posix.isAbsolute(n) || n.split('/').includes('..')) problem = 'is not a path inside the repository';
    else if (!n.startsWith(`${DIR}/`)) problem = `is outside the prototype directory ${DIR}/ — a prototype's files all live there (and \`remove\` will never touch anything else)`;
    else if (ownPath(n)) problem = 'is one of the runtime\'s own files — nobody claims those';
    else if (isManifestPath(n)) problem = `is in the manifests directory ${MANIFESTS}/, where every .json is read as a manifest — keep fixtures in a subdirectory`;
    list.push({ path: n, kind: 'file', entry: f, problem });
  }
  for (const k of Object.keys(isObj(m.shadows) ? m.shadows : {})) {
    const n = posix.normalize(k);
    let problem = null;
    if (/[\\\0]/.test(k) || posix.isAbsolute(n) || n.split('/').includes('..') || !n.startsWith(`${PRODUCT}/`)) problem = `is not a file inside the product tree ${PRODUCT}/`;
    const copy = problem ? n : overlayOf(n);
    if (!problem && (ownPath(copy) || isManifestPath(copy))) problem = 'would put its copy on one of the runtime\'s own files or on a manifest — such a file cannot be shadowed';
    list.push({ path: copy, kind: 'shadow', entry: k, product: n, problem });
  }
  return list;
}

/** Every file under the overlay, as paths from the repository root (symlinks reported, not followed). */
function walkOverlay() {
  const files = [], links = [];
  const go = (dirRel) => {
    for (const name of readdirSync(abs(dirRel))) {
      if (name === '.DS_Store') continue;
      const rel = `${dirRel}/${name}`;
      const st = lstatSync(abs(rel));
      if (st.isSymbolicLink()) links.push(rel);
      else if (st.isDirectory()) go(rel);
      else files.push(rel);
    }
  };
  if (existsSync(OVERLAY_ABS) && lstatSync(OVERLAY_ABS).isDirectory()) go(DIR);
  return { files, links };
}

// ── check ────────────────────────────────────────────────────────────────────────────────
/** { failures: [{slug|null, text}], warnings: [{slug|null, text}] } — the manifest.md rules. */
function runCheck() {
  const failures = [], warnings = [];
  const fail = (slug, text) => failures.push({ slug, text });
  const warn = (slug, text) => warnings.push({ slug, text });
  const manifests = loadManifests();
  const owners = new Map(); // overlay path → [{ slug, kind }]
  const answered = new Map(); // endpoint → [slug]
  const bases = new Map(); // product file → Map(base → [slug])

  for (const { slug, rel, data, parseError } of manifests) {
    if (parseError) { fail(slug, `${rel} is not valid JSON (${parseError}) — fix it; nothing can be listed or removed until it parses`); continue; }
    for (const text of shapeProblems(data, slug)) fail(slug, `${rel}: ${text}`);
    if (!isObj(data)) continue;
    for (const a of Array.isArray(data.answers) ? data.answers : []) {
      if (isText(a)) answered.set(a, [...(answered.get(a) || []), slug]);
    }
    for (const c of claimsOf(data)) {
      if (c.problem) { fail(slug, `${rel} names "${c.entry}", which ${c.problem}`); continue; }
      owners.set(c.path, [...(owners.get(c.path) || []), { slug, kind: c.kind }]);
      const st = (() => { try { return lstatSync(abs(c.path)); } catch { return null; } })();
      if (!st) {
        fail(slug, `${rel} names ${c.path}, which does not exist — restore the file, or remove the entry (a claim to a missing file is a manifest that has started lying)`);
      } else if (st.isSymbolicLink() || !st.isFile()) {
        fail(slug, `${c.path} is not a regular file — a prototype's files are plain files (a link could lead out of the prototype directory)`);
      } else if (c.kind === 'shadow') {
        const perBase = bases.get(c.product) || new Map();
        const id = data.shadows[c.entry];
        perBase.set(id, [...(perBase.get(id) || []), slug]);
        bases.set(c.product, perBase);
        if (hasMarkers(abs(c.path))) warn(slug, `${c.path} still has conflict markers (<<<<<<<) — it is served as it is; resolve them before the next showing`);
        if (!existsSync(abs(c.product))) {
          warn(slug, `${c.product}, which ${c.path} was copied from, is gone — the shadow has nothing to follow; decide by hand on the item`);
        } else {
          const now = idOf(c.product);
          if (now && now !== id) warn(slug, `the shadow ${c.path} is stale: ${c.product} changed since it was copied — run: node ${DIR}/cli.mjs rebase ${c.product}`);
        }
      }
    }
  }

  // Rule 1, the other half: every file in the overlay is claimed or is the runtime's own.
  const { files, links } = walkOverlay();
  const manifestSlugs = manifests.map((m) => m.slug);
  const hint = (() => {
    const mine = branchName().startsWith(CONFIG.branchPrefix) ? branchName().slice(CONFIG.branchPrefix.length) : null;
    if (mine && manifestSlugs.includes(mine)) return manifestRel(mine);
    if (manifestSlugs.length === 1) return manifestRel(manifestSlugs[0]);
    return manifestSlugs.length ? `the manifest of the prototype it belongs to (${manifestSlugs.map(manifestRel).join(', ')})` : `a manifest — create one with: node ${DIR}/cli.mjs new <slug> --item <n>`;
  })();
  for (const f of files) {
    if (ownPath(f) || isManifestPath(f) || owners.has(f)) continue;
    fail(null, `${f} belongs to no prototype — if it is part of one, add "${f}" to "files" in ${hint}; if it is not, delete it (an unclaimed file is work nobody can attribute and no command will ever remove)`);
  }
  for (const l of links) fail(null, `${l} is a symbolic link — not allowed in the prototype directory (it could lead anywhere); replace it with a real file`);

  for (const [path, list] of owners) {
    if (list.length > 1 && !list.every((o) => o.kind === 'shadow')) {
      for (const o of list) fail(o.slug, `${path} is claimed by ${list.map((x) => x.slug).join(' and ')}, and only a shadow of the same product file may be shared — removing either prototype would delete the other's file`);
    }
  }
  for (const [endpoint, slugs] of answered) {
    if (slugs.length > 1) for (const s of slugs) fail(s, `"${endpoint}" is answered by ${slugs.join(' and ')} — two prototypes on one endpoint race instead of agreeing; one of them must stop answering it, or they must become one prototype`);
  }
  for (const [product, perBase] of bases) {
    if (perBase.size > 1) warn(null, `prototypes record different bases for the shared shadow of ${product} (${[...perBase].map(([id, s]) => `${s.join('+')}: ${id.slice(0, 10)}`).join('; ')}) — run: node ${DIR}/cli.mjs rebase ${product}, which records one base in all of them`);
  }
  return { failures, warnings, manifests };
}

function cmdCheck() {
  const { failures, warnings, manifests } = runCheck();
  for (const f of failures) out(`FAIL  ${f.slug ? `${f.slug}: ` : ''}${f.text}`);
  for (const w of warnings) out(`warn  ${w.slug ? `${w.slug}: ` : ''}${w.text}`);
  out(`check: ${manifests.length} prototype(s), ${failures.length} failure(s), ${warnings.length} warning(s)`
    + (failures.length ? ' — each FAIL line says what to do about it' : warnings.length ? ' — warnings never fail the check (they are shown, not failed)' : ''));
  return failures.length ? 1 : 0;
}

// ── new ──────────────────────────────────────────────────────────────────────────────────
/** A product file given as a path from the repository root, or from inside the product tree. */
function productKey(arg) {
  const tries = [posix.normalize(String(arg)), posix.normalize(`${PRODUCT}/${arg}`)];
  for (const n of tries) {
    if (posix.isAbsolute(n) || n.split('/').includes('..') || /[\\\0]/.test(n) || !n.startsWith(`${PRODUCT}/`)) continue;
    if (existsSync(abs(n))) return n;
  }
  return refuse(`${arg}: no such file in the product tree ${PRODUCT}/ — give its path from the repository root, or from inside ${PRODUCT}/`);
}

function cmdNew(argv) {
  const o = parseArgs(argv, { lists: ['shadow'], values: ['item', 'title', 'owner'] });
  const slug = o._[0];
  if (!slug) throw new Usage('new needs a slug');
  if (!SLUG_RE.test(slug)) refuse(`"${slug}" is not a slug: 2-24 lower-case letters, digits and dashes, not starting or ending with a dash — it is the manifest's file name, and in hosted mode part of the address`);
  if (RESERVED.includes(slug)) refuse(`"${slug}" is a name the runtime or the master prototype uses (${RESERVED.join(', ')}) — pick another`);
  if (existsSync(abs(manifestRel(slug)))) refuse(`the slug "${slug}" is taken: ${manifestRel(slug)} exists`);
  const item = Number(o.item);
  if (o.item === undefined || !(Number.isInteger(item) && item > 0)) refuse('a prototype belongs to a tracker item (the manifest field "item", how the plan and the acceptance are one hop away) — pass --item <n>');
  const owner = (o.owner || git(['config', 'user.name'], { quiet: true }) || '').trim();
  if (!owner) refuse('"owner" is required (whom to tell about a stale shadow) — pass --owner <name>, or set git config user.name');
  if (!existsSync(abs(PRODUCT))) refuse(`the product tree ${PRODUCT}/ does not exist — set PRODUCT_DIR in the ADAPT block of cli.mjs`);

  const manifests = loadManifests().filter((m) => isObj(m.data));
  const shadows = {};
  const plan = []; // [{ key, copy, fresh }]
  for (const arg of o.shadow) {
    const key = productKey(arg);
    const copy = overlayOf(key);
    if (ownPath(copy) || isManifestPath(copy) || isInside(`${DIR}/${FIXTURES_DIRNAME}`, copy)) refuse(`${key}: its copy ${copy} would land on a runtime file, a manifest or the fixtures — such a file cannot be shadowed`);
    const sharers = manifests.filter((m) => isObj(m.data.shadows) && key in m.data.shadows);
    if (sharers.length) {
      // Another prototype shadows it already: there is ONE overlay, so this one claims the SAME file
      // and records the same base. Both edit it; their branches meet as an ordinary merge conflict.
      if (!existsSync(abs(copy))) refuse(`${key}: ${sharers[0].slug} records a shadow of it, but ${copy} is missing — run \`check\` first`);
      shadows[key] = sharers[0].data.shadows[key];
      plan.push({ key, copy, fresh: false, sharedWith: sharers.map((s) => s.slug) });
    } else {
      if (existsSync(abs(copy))) refuse(`${copy} exists and no prototype claims it — it may be somebody's work; claim it or move it away, then retry (it is never overwritten)`);
      plan.push({ key, copy, fresh: true });
    }
  }
  if (new Set(plan.map((p) => p.key)).size !== plan.length) refuse('the same --shadow is given twice');

  // Everything checked; now write.
  for (const p of plan) {
    if (!p.fresh) continue;
    const id = idOf(p.key, true);
    if (!id) refuse(`git could not hash ${p.key}`);
    mkdirSync(dirname(abs(p.copy)), { recursive: true });
    copyFileSync(abs(p.key), abs(p.copy));
    shadows[p.key] = id;
  }
  const title = o.title || slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
  const manifest = {
    slug, title, item, spec: null, owner, created: new Date().toISOString().slice(0, 10),
    files: [], shadows, answers: [], examples: [],
  };
  mkdirSync(abs(MANIFESTS), { recursive: true });
  writeJson(abs(manifestRel(slug)), manifest);

  out(`manifest  ${manifestRel(slug)}  (item #${item}, owner ${owner})`);
  for (const p of plan) {
    out(p.fresh ? `shadow    ${p.copy}  (copied from ${p.key} @ ${shadows[p.key].slice(0, 10)})`
      : `shadow    ${p.copy}  (already shadowed by ${p.sharedWith.join(', ')} — you share that file, same base)`);
  }
  out();
  out('Next:');
  out(`  - every file you add under ${DIR}/ goes in "files" of ${manifestRel(slug)} (fixtures included); \`check\` says which one you forgot`);
  out('  - "answers" lists the endpoints or commands your fixtures answer; "examples" holds the plan\'s examples for `look`');
  out(`  - the prototype's branch, where the project names one, is ${CONFIG.branchPrefix}${slug}`);
  out(`  - run it: node ${DIR}/cli.mjs serve`);
  return 0;
}

// ── serve ────────────────────────────────────────────────────────────────────────────────
function chooseName(manifests) {
  const b = branchName();
  if (b.startsWith(CONFIG.branchPrefix) && b.length > CONFIG.branchPrefix.length) return b.slice(CONFIG.branchPrefix.length);
  const valid = manifests.filter((m) => isObj(m.data));
  return valid.length === 1 ? valid[0].slug : 'master prototype';
}

function runtimeEnv({ port, role, manifests }) {
  const hidden = [...OWN_FILES];
  for (const m of manifests) {
    const r = posix.relative(DIR, m.rel);
    if (!r.startsWith('..')) hidden.push(r);
  }
  return {
    ...process.env,
    PROTOTYPE_ROOT: ROOT,
    PROTOTYPE_PRODUCT_DIR: abs(PRODUCT),
    PROTOTYPE_OVERLAY_DIR: OVERLAY_ABS,
    PROTOTYPE_HIDDEN: JSON.stringify(hidden),
    PROTOTYPE_FIXTURES_DIR: FIXTURES_DIRNAME,
    PROTOTYPE_NAME: chooseName(manifests),
    PROTOTYPE_COMMIT: shortCommit(),
    PORT: String(port),
    ...(role ? { ROLE: role } : {}),
  };
}

function resolvePort(flag) {
  const fromUrl = CONFIG.localUrl ? Number(new URL(CONFIG.localUrl).port) : 0;
  const port = Number(flag ?? process.env.PORT ?? (fromUrl || PORT));
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Usage('the port must be a number from 1 to 65535');
  return port;
}

/** The page a prototype is entered by: a new page, or the product page it shadows. */
function entryOf(m) {
  const claims = claimsOf(m.data).filter((c) => !c.problem && /\.html?$/i.test(c.path));
  const pick = claims.find((c) => c.kind === 'file') || claims[0];
  if (!pick) return null;
  const urlPath = pick.path.slice(DIR.length + 1);
  return { path: urlPath.replace(/(^|\/)index\.html?$/i, '$1'), shadows: pick.kind === 'shadow' ? pick.entry : null };
}

function cmdServe(argv) {
  const o = parseArgs(argv, { values: ['port', 'role'] });
  const port = resolvePort(o.port);
  if (!existsSync(abs(PRODUCT))) refuse(`the product tree ${PRODUCT}/ does not exist — set PRODUCT_DIR in the ADAPT block of cli.mjs`);
  const runtime = join(HERE, 'runtime.mjs');
  if (!existsSync(runtime)) refuse('runtime.mjs is not beside cli.mjs — copy both from the prototype-flow skill\'s references/');
  const manifests = loadManifests();
  const base = `http://localhost:${port}/`;
  if (!manifests.length) out('No prototypes yet — this serves the product as it is. Create one with: new <slug> --item <n>');
  for (const m of manifests.filter((x) => isObj(x.data))) {
    const e = entryOf(m);
    out(`${m.slug}: ${e ? `${base}${e.path}${e.shadows ? `   (the product page ${e.shadows}, changed)` : '   (a new page)'}` : 'no page — it answers the API / fixtures only'}`);
  }
  const child = spawn(process.execPath, [runtime], { stdio: 'inherit', env: runtimeEnv({ port, role: o.role, manifests }) });
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
  return new Promise((done) => child.on('exit', (code) => done(code ?? 0)));
}

// ── rebase ───────────────────────────────────────────────────────────────────────────────
function cmdRebase(argv) {
  if (argv.length !== 1) throw new Usage('rebase takes one product file');
  const key = productKey(argv[0]);
  const copy = overlayOf(key);
  const sharers = loadManifests().filter((m) => isObj(m.data) && isObj(m.data.shadows) && key in m.data.shadows);
  if (!sharers.length) refuse(`no prototype shadows ${key} — nothing to bring up to date`);
  const recorded = [...new Set(sharers.map((m) => m.data.shadows[key]))];
  if (recorded.length > 1) refuse(`${sharers.map((s) => s.slug).join(' and ')} record different bases for ${key} (${recorded.map((r) => r.slice(0, 10)).join(', ')}), so there is no single ancestor to merge from — decide which version both copies were taken from (git log -- ${key}; git rev-parse <commit>:${key}) and let one manifest's id stand for both`);
  const base = recorded[0];
  if (!existsSync(abs(copy))) refuse(`${copy} is missing — the shadow is claimed but gone; run \`check\``);
  if (hasMarkers(abs(copy))) refuse(`${copy} still has conflict markers from an earlier merge — resolve them first (a merge on top of markers would invent changes), then run rebase again`);
  const now = idOf(key, true);
  if (now === base) { out(`${copy} already follows ${key} — nothing to do.`); return 0; }
  const baseBytes = git(['cat-file', 'blob', base], { quiet: true, buffer: true });
  if (!baseBytes) refuse(`the version ${base.slice(0, 10)} that ${copy} was copied from is not in this repository (fetch, or it was garbage-collected) — rebase by hand`);

  // Three-way: the shadow (ours), the recorded base, the product file as it is now (theirs).
  const tmp = mkdtempSync(join(tmpdir(), 'prototype-rebase-'));
  try {
    writeFileSync(join(tmp, 'base'), baseBytes);
    copyFileSync(abs(key), join(tmp, 'theirs'));
    const r = spawnSync('git', ['merge-file', '-L', copy, '-L', `${key} @ ${base.slice(0, 10)}`, '-L', `${key} now`, abs(copy), join(tmp, 'base'), join(tmp, 'theirs')], { cwd: ROOT, encoding: 'utf8' });
    if (r.status === null || r.status < 0 || r.status > 127) refuse(`git merge-file could not merge ${key} (${(r.stderr || '').trim() || 'binary file?'}) — the shadow was not changed`);
    // The new base is recorded WHETHER OR NOT the merge was clean. The shadow now contains the
    // product's new version as far as a machine can put it there; the rest is markers a person
    // resolves — and `check` warns about markers until they are gone. Withholding the base would
    // be worse: after resolving by hand, the next `rebase` would merge the OLD base against the
    // resolved file and conflict with the person's own resolution, for ever.
    for (const m of sharers) {
      m.data.shadows[key] = now;
      writeJson(abs(m.rel), m.data);
    }
    out(`recorded ${now.slice(0, 10)} as the base of ${key} in ${sharers.map((s) => s.rel).join(', ')}`);
    if (r.status === 0) { out(`${copy}: merged cleanly. Look at it before committing — a clean merge is not a correct one.`); return 0; }
    err(`${copy}: ${r.status} conflict(s) left in the file as <<<<<<< / >>>>>>> markers. Resolve them and commit; \`check\` warns until they are gone, and the runtime serves the file as it is.`);
    return 1;
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// ── remove ───────────────────────────────────────────────────────────────────────────────
function cmdRemove(argv) {
  if (argv.length !== 1) throw new Usage('remove takes one slug');
  const slug = argv[0];
  if (!SLUG_RE.test(slug)) refuse(`"${slug}" is not a slug`);
  const all = loadManifests();
  const mine = all.find((m) => m.slug === slug);
  if (!mine) refuse(`there is no prototype "${slug}" (${manifestRel(slug)} does not exist)`);

  // Rule 3: nothing on the word of a manifest that fails rule 1 — it names paths nobody has checked.
  const { failures } = runCheck();
  // A failure that is not ANOTHER prototype's alone also stops it: one with no slug (an unclaimed file,
  // a symbolic link in the prototype directory) means the directory itself cannot be trusted.
  const own = failures.filter((f) => f.slug === slug || f.slug === null);
  if (own.length) refuse(`${manifestRel(slug)} fails the manifest rules, so nothing was removed — it names paths nobody has checked, or the prototype directory holds something nobody has:\n${own.map((f) => `  - ${f.text}`).join('\n')}\nFix those (\`check\` repeats them), then remove.`);

  const claimedByOthers = new Set(all.filter((m) => m.slug !== slug && isObj(m.data)).flatMap((m) => claimsOf(m.data).map((c) => c.path)));
  const planned = [], kept = [];
  for (const c of claimsOf(mine.data)) {
    if (claimedByOthers.has(c.path)) { kept.push({ path: c.path, why: 'another prototype claims it too' }); continue; }
    planned.push(c.path);
  }
  // Resolve and verify EVERY path before deleting any: under the prototype directory, a plain file,
  // no link in its way. The product file a shadow was copied from is never a candidate — only the copy.
  const realOverlay = existsSync(OVERLAY_ABS) ? realpathSync(OVERLAY_ABS) : null;
  for (const rel of planned) {
    const a = abs(rel);
    const bad = !isInside(`${DIR}`, rel) || !realOverlay
      || lstatSync(a, { throwIfNoEntry: false })?.isSymbolicLink()
      || !(() => { try { const p = realpathSync(dirname(a)); return p === realOverlay || p.startsWith(realOverlay + sep); } catch { return false; } })();
    if (bad) refuse(`${rel} resolves outside the prototype directory ${DIR}/ — refusing to delete anything`);
  }
  for (const rel of planned) { unlinkSync(abs(rel)); out(`removed  ${rel}`); }
  unlinkSync(abs(mine.rel)); out(`removed  ${mine.rel}`);
  for (const k of kept) out(`kept     ${k.path}  (${k.why})`);

  // Prune the directories this emptied — never the prototype directory (or the manifests
  // directory) itself.
  const roots = new Set([DIR, MANIFESTS]);
  for (const start of new Set([...planned, mine.rel].map((r) => posix.dirname(r)))) {
    for (let d = start; !roots.has(d) && (isInside(DIR, d) || isInside(MANIFESTS, d)); d = posix.dirname(d)) {
      try { rmdirSync(abs(d)); out(`pruned   ${d}/`); } catch { break; } // not empty: stop
    }
  }
  return 0;
}

// ── look ─────────────────────────────────────────────────────────────────────────────────
const fenceFor = (text) => '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((m) => m[0].length + 1)));

function shorten(text) {
  let t = text;
  const lines = t.split('\n');
  if (lines.length > LOOK_MAX_LINES) {
    const omitted = lines.length - LOOK_KEEP_HEAD - LOOK_KEEP_TAIL;
    t = [...lines.slice(0, LOOK_KEEP_HEAD), `[look: ${omitted} lines omitted — the output is ${lines.length} lines; the first ${LOOK_KEEP_HEAD} and the last ${LOOK_KEEP_TAIL} are shown]`, ...lines.slice(-LOOK_KEEP_TAIL)].join('\n');
  }
  if (t.length > LOOK_MAX_CHARS) {
    t = `${t.slice(0, LOOK_MAX_CHARS)}\n[look: output cut at ${LOOK_MAX_CHARS} of ${t.length} characters]`;
  }
  return t;
}

function freePort(preferred) {
  return new Promise((done) => {
    const tryPort = (p) => {
      const s = createServer();
      s.once('error', () => (p === 0 ? done(0) : tryPort(0)));
      s.listen(p, '127.0.0.1', () => { const got = s.address().port; s.close(() => done(got)); });
    };
    tryPort(preferred);
  });
}

async function startRuntimeForLook(manifests) {
  const runtime = join(HERE, 'runtime.mjs');
  if (!existsSync(runtime)) refuse('an example uses $PROTOTYPE_URL but runtime.mjs is not beside cli.mjs');
  const port = await freePort(resolvePort());
  const child = spawn(process.execPath, [runtime], { stdio: ['ignore', 'ignore', 'inherit'], env: runtimeEnv({ port, manifests }) });
  let exited = false;
  child.on('exit', () => { exited = true; });
  for (let i = 0; i < 100; i++) {
    if (exited) refuse('the runtime exited while starting (its message is above)');
    try { const r = await fetch(`http://127.0.0.1:${port}/__stub__`); if (r.ok) return { child, url: `http://localhost:${port}` }; } catch { /* not yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  return refuse('the runtime did not answer within 10 seconds');
}

async function cmdLook(argv) {
  const o = parseArgs(argv, { values: ['out'] });
  const slug = o._[0];
  if (!slug) throw new Usage('look needs a slug');
  const m = loadManifests().find((x) => x.slug === slug);
  if (!m) refuse(`there is no prototype "${slug}"`);
  if (m.parseError) refuse(`${m.rel} is not valid JSON: ${m.parseError}`);
  const bad = shapeProblems(m.data, slug);
  if (bad.length) refuse(`${m.rel} is not a valid manifest, so there is no plan to run:\n${bad.map((b) => `  - ${b}`).join('\n')}`);
  const examples = m.data.examples || [];
  if (!examples.length) refuse(`${m.rel} has no "examples". The plan's examples live in the tracker item, which this command cannot read offline: copy each example's sentence into "examples" as {"says": "…", "run": "<command line>"} (or {"says": "…", "notShown": "<reason>"}) and run look again. A look-list is the plan's examples, all of them.`);

  const needsRuntime = examples.some((e) => e.run && /\$\{?PROTOTYPE_URL\b/.test(e.run));
  const runtime = needsRuntime ? await startRuntimeForLook(loadManifests()) : null;
  const dirty = git(['status', '--porcelain'], { quiet: true });
  const parts = [
    `# Look-list: ${m.data.title} (${slug})`, '',
    `- prototype: ${slug} — ${m.data.title}`,
    `- item: #${m.data.item}`,
    `- commit: ${shortCommit()}${dirty ? ' (the working tree has uncommitted changes: this transcript shows them, the commit does not)' : ''}`,
    `- date: ${new Date().toISOString().slice(0, 10)}`,
    '- data: invented — nothing here was read from, or written to, anything real',
    ...(runtime ? [`- runtime: started by look for the examples that use $PROTOTYPE_URL (it was ${runtime.url} for this run)`] : []),
    '',
  ];
  try {
    for (const [i, ex] of examples.entries()) {
      parts.push(`## ${i + 1}. ${ex.says}`, '');
      if (ex.notShown) { parts.push(`Not shown: ${ex.notShown}`, ''); continue; }
      // Through the shell, from the repository root, exactly as written; stderr and stdout in one
      // stream so the order is the order the person would have seen. POSIX sh.
      const r = spawnSync('/bin/sh', ['-c', `(\n${ex.run}\n) 2>&1`], {
        cwd: ROOT, encoding: 'utf8', timeout: LOOK_TIMEOUT_MS, maxBuffer: 64 * 1024 * 1024,
        env: { ...process.env, NO_COLOR: '1', ...(runtime ? { PROTOTYPE_URL: runtime.url } : {}) },
      });
      let output = r.stdout || '';
      if (output && !output.endsWith('\n')) output += '\n';
      const status = r.error && r.error.code === 'ETIMEDOUT' ? `timed out after ${LOOK_TIMEOUT_MS / 1000} s (killed)`
        : r.signal ? `killed by ${r.signal}` : r.error ? `could not run: ${r.error.message}` : `exit ${r.status}`;
      const shown = shorten(output);
      const body = `$ ${ex.run}\n${shown}${shown === '' || shown.endsWith('\n') ? '' : '\n'}${status}\n`;
      const fence = fenceFor(body);
      parts.push(`${fence}text`, body.replace(/\n$/, ''), fence, '');
    }
  } finally {
    if (runtime) runtime.child.kill();
  }
  parts.push('## Run it yourself', '', 'From a clone, at this commit:', '');
  parts.push('```sh', `git checkout ${shortCommit()}`, CONFIG.serveCommand || `node ${DIR}/cli.mjs serve`, '```', '');

  const text = parts.join('\n');
  if (o.out) {
    mkdirSync(dirname(resolve(o.out)), { recursive: true });
    writeFileSync(resolve(o.out), text);
    out(`look-list written: ${o.out} (${examples.length} example(s))`
      + (isInside(DIR, toRel(resolve(o.out))) ? ` — it is under ${DIR}/, so it is a prototype file: add "${toRel(resolve(o.out))}" to "files" of ${m.rel}` : ''));
  } else {
    process.stdout.write(text);
  }
  return 0;
}

// ── main ─────────────────────────────────────────────────────────────────────────────────
const COMMANDS = { new: cmdNew, serve: cmdServe, look: cmdLook, rebase: cmdRebase, check: cmdCheck, remove: cmdRemove };
const [cmd, ...rest] = process.argv.slice(2);
if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') { out(USAGE); process.exit(cmd ? 0 : 2); }
if (!COMMANDS[cmd]) { err(`prototype: unknown command "${cmd}"\n${USAGE}`); process.exit(2); }
try {
  process.exitCode = await COMMANDS[cmd](rest);
} catch (e) {
  if (e instanceof Usage) { err(`prototype: ${e.message}\n${USAGE}`); process.exitCode = 2; }
  else if (e instanceof Refusal) { err(`prototype: ${e.message}`); process.exitCode = 1; }
  else throw e;
}
