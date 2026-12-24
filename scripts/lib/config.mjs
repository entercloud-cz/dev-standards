/**
 * Read a consumer project's dev-standards configuration.
 *
 * Everything project-specific lives in `.dev-standards.json` at the repo root, so the
 * shared scripts carry no repo slug, path or username. A missing or incomplete config is
 * an explicit error rather than a silent default: guessing the tracker repo would file
 * issues somewhere unexpected.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, posix } from 'node:path';

export const CONFIG_FILE = '.dev-standards.json';

export function loadConfig(root = process.cwd()) {
  const path = join(root, CONFIG_FILE);
  if (!existsSync(path)) {
    throw new Error(`${CONFIG_FILE} not found in ${root}. Run: npx github:entercloud-cz/dev-standards install`);
  }
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (e) {
    throw new Error(`${CONFIG_FILE} does not parse as JSON: ${e.message}`);
  }
}

/**
 * A lane is configured either as a bare username or as an object naming an owner and the
 * people who also work there. Both forms are read here and NOWHERE else: what leaves this
 * function is always `owners[lane] = username | null` and `contributors[lane] = [...]`, so
 * no caller ever handles two shapes. The bare string is the original form and keeps meaning
 * "owner, no contributors" for ever — an `update` preserves a project's issueFlow block, so
 * configs written before contributors existed stay in the wild indefinitely.
 *
 * A lane with contributors but no owner is legitimate: it registers the lane and files its
 * issues unassigned. Key order is preserved, because it is the lane order of the index.
 */
function normaliseOwners(raw) {
  const owners = {}, contributors = {};
  for (const [lane, value] of Object.entries(raw || {})) {
    const isObject = value && typeof value === 'object' && !Array.isArray(value);
    owners[lane] = (isObject ? value.owner : value) || null;
    contributors[lane] = isObject && Array.isArray(value.contributors) ? value.contributors : [];
  }
  return { owners, contributors };
}

/** The `issueFlow` section, validated. Env vars win so CI can override without a commit. */
export function issueFlowConfig(root = process.cwd()) {
  const cfg = loadConfig(root).issueFlow || {};
  const { owners, contributors } = normaliseOwners(cfg.owners);
  const out = {
    repo: process.env.DEV_STANDARDS_REPO || cfg.repo,
    manifest: cfg.manifest || 'docs/issues-seed.json',
    workDocument: cfg.workDocument || 'docs/BACKLOG.md',
    // lane → GitHub username (or null). Used to assign an issue at creation; a lane with no
    // owner simply creates the issue unassigned rather than failing.
    owners,
    // lane → the people who also work there. Nothing here reads this to decide anything:
    // assignment stays single, because "what am I working on" has to have one answer.
    // It is the canonical note of who works a lane, and what a CODEOWNERS file is kept
    // in step with by hand.
    contributors,
    // The track name meaning "this item spans lanes". Configurable because a project that
    // has three lanes cannot call the cross-lane one `both` and still be understood; the
    // default keeps every existing project unchanged.
    crossLaneLabel: cfg.crossLaneLabel || 'both',
    // For cross-lane items: which lane goes first when the item does not say.
    defaultFirstLane: cfg.defaultFirstLane || null,
    // Label vocabulary the scripts must recognise. `priorities` is ordered most-urgent
    // first; P0/P1/P2 is a conventional default, and a project that names its priority
    // labels differently overrides it here — the scripts never assume the P scheme.
    labels: { priorities: ['P0', 'P1', 'P2'], ...(cfg.labels || {}) },
  };
  if (out.repo === 'ORG/REPO') {
    throw new Error(`issueFlow.repo in ${CONFIG_FILE} is still the install placeholder — set it to the project's tracker repo`);
  }
  if (!out.repo) {
    throw new Error(`issueFlow.repo is required in ${CONFIG_FILE} (e.g. "org/repo")`);
  }
  return out;
}

// ── prototypeFlow ────────────────────────────────────────────────────────────
// The optional `prototypeFlow` block: where a project's prototypes live, how they are
// reached, and which mode it has chosen. It is opt-in and the project's own — but when a
// script or `check` reads it, it is validated here and NOWHERE else, so the CLI and the
// script can never disagree about what well-formed means.

const MODES = ['hosted', 'local', 'none'];
const STRING_KEYS = ['dir', 'manifests', 'shadowsUnder', 'branchPrefix', 'localUrl', 'board', 'reason'];
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/** Problems with a `prototypeFlow` block, one sentence each; empty means well-formed. Pure. */
export function validatePrototypeFlow(block) {
  if (!isObject(block)) return ['prototypeFlow must be an object'];
  const problems = [];
  if (!MODES.includes(block.mode)) {
    problems.push(`prototypeFlow.mode must be one of ${MODES.join(', ')} (got ${JSON.stringify(block.mode)})`);
  }
  for (const key of STRING_KEYS) {
    if (block[key] !== undefined && typeof block[key] !== 'string') problems.push(`prototypeFlow.${key} must be a string`);
  }
  for (const key of ['dir', 'manifests', 'shadowsUnder']) {
    const v = block[key];
    if (typeof v !== 'string' || v === '') continue;
    if (v.startsWith('/') || v.startsWith('\\') || /^[A-Za-z]:/.test(v)) problems.push(`prototypeFlow.${key} must be a path inside the repository, relative to its root (not absolute)`);
    else if (v.split(/[\\/]/).includes('..')) problems.push(`prototypeFlow.${key} must not contain ".." — it is a path inside the repository`);
  }
  if (block.mode === 'none' && !isText(block.reason)) {
    problems.push('prototypeFlow.reason is required (a non-empty string) when mode is "none" — say why this project has no prototypes');
  }
  for (const key of ['commands', 'steps']) {
    if (block[key] === undefined) continue;
    if (!isObject(block[key])) { problems.push(`prototypeFlow.${key} must be an object`); continue; }
    for (const [k, v] of Object.entries(block[key])) {
      if (!isText(v)) problems.push(`prototypeFlow.${key}.${k} must be a non-empty string`);
    }
  }
  if (block.hosted !== undefined) {
    if (!isObject(block.hosted)) problems.push('prototypeFlow.hosted must be an object');
    else for (const [k, v] of Object.entries(block.hosted)) {
      if (typeof v !== 'string') problems.push(`prototypeFlow.hosted.${k} must be a string`);
    }
  }
  if (block.mode === 'hosted') {
    const url = isObject(block.hosted) ? block.hosted.url : undefined;
    if (typeof url !== 'string' || !url.includes('{slug}')) {
      problems.push('prototypeFlow.hosted.url is required when mode is "hosted" and must contain {slug}');
    }
  }
  return problems;
}

/**
 * The `prototypeFlow` section, validated and normalised. Required, never guessed (a project
 * that has not opted in gets an error that says how, not a default). The only defaults are
 * the two conventional ones — `dir` and `branchPrefix` — and `manifests` follows `dir`.
 *
 * `repo` is the tracker repository from issueFlow, or null when that is not set: links to the
 * item and the pull request need it, a local listing does not, so a missing repo must not
 * stop an offline `status` — those links are simply left out.
 */
export function prototypeFlowConfig(root = process.cwd()) {
  const block = loadConfig(root).prototypeFlow;
  if (block === undefined) {
    throw new Error(`prototypeFlow is missing from ${CONFIG_FILE} — this project has not opted into the prototype flow. `
      + 'Add a "prototypeFlow" block with a mode (hosted, local or none) as described in the prototype-flow skill, '
      + 'or leave prototype-links.mjs out of your hooks.');
  }
  const problems = validatePrototypeFlow(block);
  if (problems.length) {
    throw new Error(`prototypeFlow in ${CONFIG_FILE} is malformed:\n  - ${problems.join('\n  - ')}`);
  }
  let repo = null;
  try { repo = issueFlowConfig(root).repo; } catch { /* no tracker repo: item and pull-request links are omitted */ }
  // './prototype/' and 'prototype' are the same place; callers compare paths as strings.
  const trim = (p) => posix.normalize(p.replace(/\\/g, '/')).replace(/\/+$/, '') || '.';
  const dir = trim(block.dir || 'prototype');
  return {
    mode: block.mode,
    reason: block.reason || null,
    dir,
    manifests: trim(block.manifests || dir),
    // Where a manifest's shadow keys are rooted: null means the repository root (the default
    // of manifest.md); a product directory means keys are relative to it.
    shadowsUnder: block.shadowsUnder ? trim(block.shadowsUnder) : null,
    branchPrefix: block.branchPrefix || 'proto/',
    commands: { ...(block.commands || {}) },
    localUrl: block.localUrl || null,
    hosted: block.hosted ? { ...block.hosted } : null,
    board: block.board || null,
    // Ordered map step → label. Never enumerated for its names here: callers look labels up.
    steps: { ...(block.steps || {}) },
    repo,
  };
}
