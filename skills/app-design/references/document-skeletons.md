# Skeletons for the two explanations

Both open with a **status blockquote** — one line of provenance and date ("Designed ahead of
the build, YYYY-MM-DD" / "Reverse-engineered from the codebase on YYYY-MM-DD — records what
the code actually does") — and one sentence naming where the sibling facts live. A reader
must be able to tell how far to trust the document and where the rest is.

## Product explanation — what a user can do and how it behaves

1. **The product loop** — one diagram, one sentence naming the source of truth.
2. **Core behaviours** — one section per feature: what it does and its edge rules, no schema.
3. **Surfaces** — per surface: purpose, component inventory, backend contract, states.
4. **Roles** — a functional matrix: which role can do what, on which surface.
5. **Onboarding and auth UX** — from first contact (sign-up, invitation, SSO) to first value.
6. **Frontend conventions** — page inventory, design tokens and layout metrics, the common
   page pattern, interaction conventions (loading, empty, error, feedback), and once code
   exists a **known drift** paragraph naming where reality already diverges.
7. **Open questions** — defect-suspect or intent, resolved with date and evidence.

## System explanation — what the system is

1. **Topology** — one diagram plus a bullet per component.
2. **Data model** — with the isolation seams (tenant, role, environment) stated explicitly.
3. **Pipelines and flows** — how data moves, what triggers what.
4. **API surface** — a summary, not a reference.
5. **Security posture** — what will be true and what already is: every invariant carries
   "⚠ not yet true in full" until verified as implemented, and is never written as achieved
   before that.
6. **Key decisions** — an index-only table into the decision records, so every *why* lives in
   one place.
7. **Verification** — at design time, how each claim *will* be verified; once code exists,
   the commands, tests and probes that check the explanation still holds.
