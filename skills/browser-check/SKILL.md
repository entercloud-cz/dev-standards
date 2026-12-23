---
name: browser-check
description: Opt-in browser verification of an application's pages — a fixture server plus a Playwright checker that catches what static analysis cannot (a page that throws on load, a nav that never renders, a wrong role gate). Use only when the user asks for real-browser checks, or when the project already carries the harness.
---

# Browser check

Static analysis proves a page *declares* the right mounts, never that it survives being
opened. A page that throws on load, a nav with zero items, a role gate showing a member what
only an admin may touch — all invisible until a real browser loads the page. And a typical
chrome asks the API for identity on every init and dies into a retry state without an
answer, so verification needs a fixture server, not a static file server.

**Strictly opt-in.** Nothing requires browser checks, and a project that has not invited
them is never asked about them. CI is a separate, deliberate decision — downloading a
browser in CI is never a default.

## Setting it up — instantiate, then own

Copy the two skeletons next to this file, `references/stub-server.mjs` and
`references/check-pages.py`, into the project (conventionally `test/ui/`). From then on the
copies are the project's own; the references here stay unedited. Adapt the marked sections:

1. **The identity fixture** — answer what the chrome actually calls on init (watch the
   network tab or read the chrome module) with the real endpoint's exact response shape,
   including the identifier formats the app pins.
2. **The rendered-chrome assertions** — selectors that prove the chrome *rendered*, not
   merely that markup declared it.
3. **The skip list** — pages that own their chrome by design and redirect stubs, each with
   its reason.
4. **Playwright**: `pip install playwright`, then `playwright install chromium` — a browser
   download the user runs deliberately.
5. **Record the run commands** in the project's how-to document (`docs-flow`).

Keep the **handshake**: the checker first asks the stub's `/__stub__` and refuses to run
against anything that does not answer with the expected role — a stale server from another
project on the same port would otherwise make every result nonsense with a straight face.

## Alongside a prototype

Where the project carries this harness and has adopted `prototype-flow`, the fixtures are the
prototype's data — one set, not two — and the project's copy of the checker gains a screenshot
per example of the plan, which is the look-list. To run the check against a prototype
runtime, that runtime must answer the handshake: `/__stub__` returning the harness
name, the repository root, the role the check asks for and the API prefix, exactly as
`references/stub-server.mjs` does and `references/check-pages.py` verifies before any page.

## The discipline

- **Fixtures, not mocks.** The stub answers recorded shapes and never grows logic the real
  API lacks — a stub with behaviour proves things that are not true.
- **A missing endpoint means add a fixture — never widen the ignore list.** Every ignore
  pattern is a class of real failures the check goes blind to.
- **Green means "the page works", never "it shows correct data"** — say so in the harness
  header. Correct data is checked against a real environment.
- **Prove the harness can fail** before trusting it: break a page on purpose (a thrown
  error, an inverted role gate) and watch it go red (`docs-flow`'s `references/guards.md`).
- **One list of exceptions, derived — never restated.** Where a page is skipped here and
  excluded from a conformance test, derive one list from the other; hand-kept copies drift
  silently.
- **Three layers, none replaces another**: static analysis (the conformance test of
  `app-design`'s contract triangle) → this browser check → real-data verification against a
  deployed environment.

## Reading a failure

Fix the page or add the missing fixture — the only two moves. Chrome that never renders
usually means the identity call went unanswered; the checker lists the endpoints the stub
404'd. A failure that survives a correct fixture is a page defect: file it (`issue-flow`)
and fix it. Never skip the page, widen the ignore pattern, or teach the stub to answer
"correctly".

## Role-gated pages

A page whose content depends on the caller's role gets its own check (the reference shows
the pattern), run once per role and asserting **both directions**: the privileged role sees
the content and no gate, the unprivileged role sees the gate and no content — and an
explanation, not a blank page.

Give refusal its own roles: a caller with **no identity** and one with an identity that is
**not permitted**. Unauthenticated and forbidden are different answers, and each refusal
check asserts the *specific* refusal — a test that accepts any failure cannot tell "the gate
works" from "the server is down".
