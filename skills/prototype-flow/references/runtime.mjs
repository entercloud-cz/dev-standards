#!/usr/bin/env node
/**
 * The local runtime of a page-shaped prototype: ONE process that serves the product's own
 * pages with the prototype directory laid over them, and answers the product's API from
 * recorded fixtures. REFERENCE SKELETON from dev-standards' prototype-flow skill: copy it into
 * the prototype directory next to cli.mjs and adapt the marked section — from then on the copy
 * is the project's own code, and nothing re-syncs it.
 *
 * It is started by `node <prototype dir>/cli.mjs serve`, which hands it the facts it must not
 * guess (where the product and the overlay are, the commit, the name) through environment
 * variables. Started bare it refuses and says so.
 *
 * WHAT IT DOES (skills/prototype-flow/references/local.md, "The runtime shape")
 *
 *   Overlay.     A page or asset is looked up in the overlay (the prototype directory) first,
 *                then in the product tree. The product tree is only ever read. A new file is a
 *                new page; a same-named file shadows the product's. Paths that climb out of
 *                either root, dot-files and symlinks leading out are refused.
 *   Own files.   The runtime's own files — this one, cli.mjs, the manifests, the fixtures
 *                directory — are named in code (HIDDEN) and are never served from the overlay,
 *                so no prototype can shadow or expose them. `/__stub__` is answered before the
 *                overlay is consulted, so no file can shadow that either.
 *   Fixtures.    `GET <API_PREFIX><name>` is answered from a JSON fixture, searched in order:
 *                the prototype's own `<overlay>/fixtures/`, then the project's test-harness
 *                fixtures (HARNESS_FIXTURES) — one set of invented data, not two. For a name
 *                with a sub-path, `/api/orders/7` reads `orders/7.json`. Within a directory a
 *                file for the current role wins: `orders.<role>.json` before `orders.json`.
 *                A fixture holds either a bare body (answered 200) or {"status": 422, "body": …}
 *                (a bare body whose ONLY keys are `status` and `body` is read as the wrapped
 *                form — avoid such a body). Its answer is whatever is recorded, nothing is
 *                computed; the query string is ignored.
 *   Sequences.   {"sequence": [answer, answer, …]} is the one thing with memory: the nth request
 *                gets the nth answer and the last one repeats. That is how "queued, then done"
 *                is recorded; it is two answers in order, not a job engine. The counter lives in
 *                memory and starts again on restart.
 *   Writes.      POST/PUT/PATCH/DELETE are answered ONLY by a fixture named for the method:
 *                `orders.POST.json`, `orders/7.DELETE.json` (role variant:
 *                `orders.POST.<role>.json`). With none the answer is 501 "not implemented in the
 *                prototype" naming the file that would answer it — never a quiet success. The
 *                request body is read by nobody and the answer depends on nothing in it.
 *   A missing GET fixture is a 404 that names the file to add: a missing endpoint means add a
 *                fixture, never teach the runtime logic (it would start proving things that are
 *                not true).
 *   It says what it is. Every answer carries `X-Prototype: <name> @ <commit>; invented data`, and
 *                every HTML page gets a small fixed banner saying the same before </body>, so a
 *                screenshot lifted out of its context cannot pass for the product.
 *   Handshake.   `GET /__stub__` answers what browser-check's check-pages.py verifies
 *                (harness, root, role, apiPrefix), so the project's page check runs against a
 *                prototype exactly as against its stub. The role comes from ROLE / --role.
 *   Isolation.   Loopback only (127.0.0.1) and only for Host headers in ALLOWED_HOSTS. No
 *                credential, no database, no network: the process makes no outbound request.
 *                It imports nothing that can reach out — keep it that way: a change to this file
 *                that imports node:https, node:net, node:dns, node:child_process or a client
 *                library is a change to the rule, and belongs on the item, not in the diff. As a
 *                tripwire (not a sandbox) fetch() and http.request()/get() are replaced by
 *                functions that throw, naming the rule.
 *   State.       In memory only (the sequence counters). Nothing is written to disk.
 *   Failure.     An exception while answering one request is that request's 500, with a
 *                one-line reason; it never ends the process.
 *
 * WHAT IT DELIBERATELY DOES NOT DO: authenticate anybody, store anything, compute a figure, run
 * the product's server-side code, proxy to a real service, or watch files (a fixture is read on
 * every request, so an edit is seen on reload). A product that is not pages — a CLI, a library —
 * has no use for this file: its prototype is the entry point that registers the overlay's
 * commands (local.md, "When there is no screen"); an API-only product keeps this file and simply
 * has an empty product tree.
 *
 *   node <prototype dir>/cli.mjs serve [--port 4173] [--role admin]
 */

import http, { createServer } from 'node:http';
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { basename, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// ── ADAPT — the few things that are the project's ─────────────────────────────────────────
// The prefix under which the real API lives. Must end with "/". browser-check learns it from
// the handshake, so this is the only place it is set.
const API_PREFIX = '/api/';
// The project's test-harness fixtures (browser-check's), as a path from the repository root, or
// null when there is none. Searched AFTER the prototype's own fixtures.
const HARNESS_FIXTURES = null; // e.g. 'test/ui/fixtures'
// The role the page check asks for when none is given — the vocabulary of browser-check's
// stub-server.mjs and check-pages.py. A role only chooses between `<name>.<role>.json` and
// `<name>.json`; it is never an identity.
const DEFAULT_ROLE = 'admin';
// Host headers this runtime answers (a page on another site must not be able to talk to a
// loopback server through a name it controls). Add a name only if the project uses one.
const ALLOWED_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
// ── end of ADAPT ─────────────────────────────────────────────────────────────────────────

const die = (msg, code = 2) => { process.stderr.write(`prototype runtime: ${msg}\n`); process.exit(code); };
const flag = (name) => { const i = process.argv.indexOf(`--${name}`); return i > 1 ? process.argv[i + 1] : undefined; };
const need = (key) => process.env[key]
  || die(`${key} is not set — this file is started by "node <prototype dir>/cli.mjs serve", which tells it where the product and the overlay are`);

if (!API_PREFIX.startsWith('/') || !API_PREFIX.endsWith('/')) die('API_PREFIX must start and end with "/"');

const ROOT = need('PROTOTYPE_ROOT');
const OVERLAY = resolve(need('PROTOTYPE_OVERLAY_DIR'));
const NAME = (process.env.PROTOTYPE_NAME || 'prototype').replace(/[^\x20-\x7e]/g, '?');
const COMMIT = (process.env.PROTOTYPE_COMMIT || 'unknown').replace(/[^\x20-\x7e]/g, '?');
const ROLE = flag('role') || process.env.ROLE || DEFAULT_ROLE;
const PORT = Number(flag('port') || need('PORT'));
if (!Number.isInteger(PORT) || PORT < 0 || PORT > 65535) die('the port must be a number from 0 to 65535');

let PRODUCT;
try { PRODUCT = realpathSync(need('PROTOTYPE_PRODUCT_DIR')); } catch { die(`the product tree ${process.env.PROTOTYPE_PRODUCT_DIR} does not exist — set PRODUCT_DIR in cli.mjs`); }
// The prototype's own fixtures directory inside the overlay — named once, in cli.mjs's ADAPT block.
const FIXTURES_DIRNAME = need('PROTOTYPE_FIXTURES_DIR');
let OVERLAY_REAL;
try { OVERLAY_REAL = realpathSync(OVERLAY); } catch { OVERLAY_REAL = null; } // no prototype yet: only the product is served

// Overlay-relative paths that are never served from the overlay: the runtime's own files.
let HIDDEN;
try { HIDDEN = JSON.parse(process.env.PROTOTYPE_HIDDEN || '[]'); } catch { die('PROTOTYPE_HIDDEN is not JSON'); }
HIDDEN = [...HIDDEN, basename(fileURLToPath(import.meta.url)), FIXTURES_DIRNAME];
// Compared lower-cased: on a case-insensitive disk /CLI.MJS is the same file as /cli.mjs.
const HIDDEN_LC = HIDDEN.map((h) => h.toLowerCase());
const hidden = (rel) => { const r = rel.toLowerCase(); return HIDDEN_LC.some((h) => r === h || r.startsWith(`${h}/`)); };

const FIXTURE_DIRS = [join(OVERLAY, FIXTURES_DIRNAME), HARNESS_FIXTURES ? join(ROOT, HARNESS_FIXTURES) : null].filter(Boolean);
const MARK = `${NAME} @ ${COMMIT}; invented data`;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.htm': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.webp': 'image/webp',
};

// The tripwire: a call that would leave the process is refused by name, with the reason.
const outbound = (what) => () => { throw new Error(`refused: a prototype makes no outbound call (${what}) — nothing real is reachable from it, by design`); };
globalThis.fetch = outbound('fetch');
http.request = outbound('http.request');
http.get = outbound('http.get');

const posixRel = (p) => relative(ROOT, p).split(sep).join('/');
const counters = new Map(); // fixture file → how many requests a sequence has answered

function esc(s) { return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// ADAPT (optional): the banner is plain text with inline minimal style and no external asset. A
// project restyles it here; it must stay on every page, fixed, and say what it says.
const BANNER = `<div role="note" style="position:fixed;left:0;right:0;bottom:0;z-index:2147483647;`
  + `padding:4px 8px;background:#222;color:#fff;font:12px/1.4 sans-serif;text-align:center">`
  + `PROTOTYPE ${esc(NAME)} @ ${esc(COMMIT)} &mdash; invented data</div>`;

function withBanner(buf) {
  // latin1 both ways keeps every byte of the page exactly as it was; the banner is ASCII.
  const html = buf.toString('latin1');
  let at = -1;
  for (const m of html.matchAll(/<\/body\s*>/gi)) at = m.index;
  const out = at < 0 ? html + BANNER : html.slice(0, at) + BANNER + html.slice(at);
  return Buffer.from(out, 'latin1');
}

function send(req, res, status, type, body, extra = {}) {
  let buf = Buffer.isBuffer(body) ? body : Buffer.from(body ?? '');
  if (type.startsWith('text/html') && status === 200) buf = withBanner(buf);
  if (status === 204 || status === 304) buf = Buffer.alloc(0);
  res.writeHead(status, {
    'X-Prototype': MARK, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff',
    'Content-Type': type, 'Content-Length': buf.length, ...extra,
  });
  res.end(buf);
}
const sendJson = (req, res, status, obj, extra) => send(req, res, status, 'application/json; charset=utf-8', JSON.stringify(obj), extra);
// `fields` are extra keys of a JSON answer; `headers` extra response headers (Allow on a 405).
const refuse = (req, res, status, reason, api, fields = {}, headers = {}) => (api
  ? sendJson(req, res, status, { error: reason, ...fields }, headers)
  : send(req, res, status, 'text/plain; charset=utf-8', `${reason}\n`, headers));

// ── pages: the overlay first, then the product tree ──────────────────────────────────────
function findStatic(pathname) {
  let p;
  try { p = decodeURIComponent(pathname); } catch { return { status: 400, reason: 'the path is not valid percent-encoding' }; }
  if (p.includes('\0') || p.includes('\\')) return { status: 400, reason: 'the path holds a character no page name has' };
  const segs = p.split('/').filter(Boolean);
  for (const s of segs) {
    if (s === '..' || s === '.') return { status: 403, reason: 'refused: a path may not climb out of the product or the overlay' };
    if (s.startsWith('.')) return { status: 403, reason: 'refused: dot-files are never served' };
  }
  let rel = segs.join('/');
  if (!rel || p.endsWith('/')) rel = rel ? `${rel}/index.html` : 'index.html';
  for (const [root, isOverlay] of [[OVERLAY_REAL, true], [PRODUCT, false]]) {
    if (!root || (isOverlay && hidden(rel))) continue;
    const abs = resolve(root, rel);
    if (!abs.startsWith(root + sep)) return { status: 403, reason: 'refused: a path may not climb out of the product or the overlay' };
    let real;
    try { real = realpathSync(abs); } catch { continue; }
    if (!real.startsWith(root + sep)) return { status: 403, reason: 'refused: that file is a link leading out of the tree it lives in' };
    try { if (!statSync(real).isFile()) continue; } catch { continue; }
    return { file: real };
  }
  return { status: 404, reason: `no ${rel} in the prototype overlay or in the product tree` };
}

// ── API: a recorded answer, nothing computed ─────────────────────────────────────────────
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isWrapped = (v) => isObj(v) && Number.isInteger(v.status) && v.status >= 200 && v.status <= 599
  && Object.keys(v).every((k) => k === 'status' || k === 'body');
const isSequence = (v) => isObj(v) && Object.keys(v).length === 1 && Array.isArray(v.sequence);

function answerApi(req, res, url) {
  req.resume(); // the request body is read by nobody
  const method = req.method;
  const read = method === 'GET' || method === 'HEAD';
  if (!read && !['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return refuse(req, res, 405, `${method} is not a method the prototype answers`, true, {}, { Allow: 'GET, HEAD, POST, PUT, PATCH, DELETE' });
  }
  let rest;
  try { rest = decodeURIComponent(url.pathname.slice(API_PREFIX.length)); } catch { return refuse(req, res, 400, 'the path is not valid percent-encoding', true); }
  const segs = rest.split('/').filter(Boolean);
  if (!segs.length) return refuse(req, res, 404, `name an endpoint: ${API_PREFIX}<name>`, true);
  if (!segs.every((s) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s))) return refuse(req, res, 400, 'refused: an endpoint name is letters, digits, dots, dashes and underscores', true);
  const base = segs.join('/');
  const suffixes = read ? [`${base}.${ROLE}.json`, `${base}.json`] : [`${base}.${method}.${ROLE}.json`, `${base}.${method}.json`];
  const candidates = FIXTURE_DIRS.flatMap((d) => suffixes.map((s) => join(d, s)));
  const file = candidates.find((f) => { try { return lstatSync(f).isFile(); } catch { return false; } });
  if (!file) {
    // The file to add: the plain name in the prototype's own fixtures (the role variant is optional).
    const want = posixRel(join(FIXTURE_DIRS[0], suffixes[1]));
    return read
      ? refuse(req, res, 404, `no recorded answer for ${method} ${url.pathname} — add the fixture ${want} (JSON: a body, or {"status": …, "body": …})`, true, { fixture: want })
      : refuse(req, res, 501, `not implemented in the prototype: ${method} ${url.pathname} has no recorded answer — to record one, add ${want}`, true, { fixture: want });
  }
  let doc;
  try { doc = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { return refuse(req, res, 500, `the fixture ${posixRel(file)} is not valid JSON: ${e.message}`, true); }
  let answer = doc;
  if (isSequence(doc)) {
    if (!doc.sequence.length) return refuse(req, res, 500, `the fixture ${posixRel(file)} holds an empty sequence`, true);
    const n = counters.get(file) || 0;
    counters.set(file, n + 1);
    answer = doc.sequence[Math.min(n, doc.sequence.length - 1)];
  }
  const { status, body } = isWrapped(answer) ? { status: answer.status, body: answer.body } : { status: 200, body: answer };
  return sendJson(req, res, status, body === undefined ? null : body);
}

// ── the request ──────────────────────────────────────────────────────────────────────────
async function handle(req, res) {
  const host = String(req.headers.host || '').replace(/:\d+$/, '');
  if (!ALLOWED_HOSTS.includes(host)) return refuse(req, res, 421, `refused: this runtime answers ${ALLOWED_HOSTS.join(', ')} only (got Host: ${host || 'none'})`, false);
  let url;
  try { url = new URL(req.url, 'http://prototype.local'); } catch { return refuse(req, res, 400, 'the request line is not a valid path', false); }

  // Handshake for browser-check's check-pages.py: proves it talks to THIS harness, its pages
  // root and its role. Answered before the overlay is consulted, so nothing can shadow it.
  if (url.pathname === '/__stub__') {
    return sendJson(req, res, 200, {
      harness: 'browser-check', root: PRODUCT, role: ROLE, apiPrefix: API_PREFIX,
      prototype: true, name: NAME, commit: COMMIT,
    });
  }
  if (url.pathname.startsWith(API_PREFIX)) return answerApi(req, res, url);

  req.resume();
  if (req.method !== 'GET' && req.method !== 'HEAD') return refuse(req, res, 405, `${req.method} ${url.pathname}: pages are read-only (the API is under ${API_PREFIX})`, false, {}, { Allow: 'GET, HEAD' });
  const found = findStatic(url.pathname);
  if (!found.file) return refuse(req, res, found.status, found.reason, false);
  return send(req, res, 200, TYPES[extname(found.file).toLowerCase()] || 'application/octet-stream', readFileSync(found.file));
}

const server = createServer(async (req, res) => {
  try {
    await handle(req, res);
  } catch (e) {
    // One request's failure is that request's 500 — never the process's.
    try {
      if (!res.headersSent) refuse(req, res, 500, `the prototype runtime failed answering ${req.method} ${req.url}: ${e && e.message}`, String(req.url).startsWith(API_PREFIX));
      else res.end();
    } catch { /* the socket is gone; nothing left to say */ }
  }
});
server.on('clientError', (_e, socket) => { if (socket.writable) socket.end('HTTP/1.1 400 Bad Request\r\n\r\n'); });
server.on('error', (e) => die(e.code === 'EADDRINUSE' ? `port ${PORT} is in use — is another prototype (or the product) already running? Pick another with --port` : e.message, 1));
server.listen(PORT, '127.0.0.1', () => {
  console.log(`prototype runtime: http://127.0.0.1:${server.address().port}/  (${MARK}; role ${ROLE}) — Ctrl-C stops it`);
});
// Keep-alive connections would hold a graceful close open for ever: drop them and leave.
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { server.closeAllConnections(); server.close(() => process.exit(0)); });
