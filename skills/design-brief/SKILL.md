---
name: design-brief
description: Elicits the design brief and lets the user choose the visual direction by looking at two or three rendered HTML variant boards, before any UI is styled. Use before styling a new application or surface, when asked for a redesign or to make something look better, or when no visual direction is recorded yet.
---

# Design brief

The brief comes from the user, and the direction is chosen by the user **by looking at
rendered variants** — adjectives do not communicate design; two people who both said
"clean" pick different boards. The craft (`frontend-design`) is applied afterwards, to each
board and then to the build, inside the chosen direction. Where `frontend-design` is muted
or absent, make the craft choices explicitly and record them. The request is filed per
`issue-flow` as usual; the boards are not extra items.

## No styling before a recorded brief

Before the first line of styling for a new application, surface or redesign, a brief must
be recorded where the project keeps its frontend conventions (the product explanation,
`docs-flow`). If one is recorded, follow it and do not re-interview. The exceptions — name
the one that applies:

- a change *within* the established direction (a new panel on an existing page) — say the
  brief already covers it;
- the user gave the direction in the request — confirm only the gaps.

## Ask, don't assume

One compact round, not an interrogation. Every unanswered question becomes a **default
named out loud** ("assuming light and dark — correct me"), never a silent choice:

1. **Audience and setting** — who looks at it, on what devices, how dense the work is.
2. **Tone** — three adjectives it should evoke, and **one it must not**.
3. **Fixed brand constraints** — colours, logo, typefaces that are given, versus free axes.
   A fixed constraint is an input to every variant, not one of the options.
4. **References** — one or two products the user likes and *why*, and one they dislike.
5. **Modes and accessibility** — light/dark, contrast, motion sensitivity, regulation.
6. **The signature** — something the product should be remembered by, or the model's to
   propose?

## Choose by looking — variant boards

Skip the boards only when the brief and the fixed constraints leave no real aesthetic fork —
and say what pinned the direction. Otherwise:

1. Build **two or three divergent directions** — different theses, not shades of one idea:
   palette family, type pairing, density and signature element each. **No variant may be
   one of the AI-default looks** `frontend-design` lists in its calibration, unless the
   user's own answers asked for it.
2. Each is a **self-contained static HTML board** — no build step, no network — showing the
   **same representative content** (navigation, a list or table, a form, an empty and an
   error state), so the user compares design, not content.
3. Add a **compare page** placing the boards side by side. Everything goes to a temp
   directory or a gitignored path: **boards are disposable and never committed**.
4. Ask the user to **pick or mix** ("A's palette with B's density"). Needing more than one
   mixing round means the directions were not divergent enough — render a new board rather
   than negotiating in prose.

## Record the outcome

The boards die; the choice must not. Record in the frontend conventions (`docs-flow`): the
palette as named values, type roles, layout metrics and density, the signature element, the
modes. A choice that closed a real fork (a framework or none, a design system or
hand-rolled) earns a decision record. Shared chrome goes under `app-design`'s consistency
contract before the third surface exists.

Whenever the user must choose between visual options later — two layouts, a density, a
colour adjustment — render them and let the user point.
