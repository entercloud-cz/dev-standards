---
name: native-first
description: Builds with what a template, framework or vendored package already ships and adapts it through its own extension points. Use in a project that stands on somebody else's template or framework — before writing a component, style, build step or module it may already provide, when an upgrade broke something, or when deciding whether a local workaround is allowed.
---

# Native first

A hand-rolled copy of something the template already ships is the code that breaks on the
next upgrade — silently: the vendor moves a token or renames a slot, the override still
runs, and one screen or stage quietly stops matching the rest. This applies to anything
somebody else maintains: an admin template, a component library, a framework's layout, an
infrastructure module set, a toolchain's conventions.

## Know where the original is

You cannot prefer the shipped thing without reading it.

- **The project's documentation map** (`docs-flow`) names the material it reads but does not
  own — its documentation, examples, sources. Read it there.
- **Not recorded?** Ask the user where it lives, then **write the answer into the map**, so
  it is answered once for everyone.
- Ask when an adaptation is actually on the table, not as an opening ritual.

## Extend through its extension points

Use the designed way to adjust it — a theme preset, a configuration hook, a slot, an
override file, a type meant to be widened — even when a shortcut is fewer lines. The test:

> **Would a vendor upgrade break this loudly, or silently?**

Loud (a compile, startup or build error) is safe: it demands attention once, at the right
moment. Silent (a copied value, a selector that stops matching, a duplicated constant) is
the expensive kind.

- Register an addition **where the thing registers its own**, rather than replacing the file
  it ships.
- **Widen a type or schema** instead of casting at each call site.
- **Read its own variables or tokens** instead of copying literals.
- Do not reach for a raw primitive where a shipped component exists; where you must, say why
  in a comment.

Vendor guidance written for an older major version is evidence of intent, not a rule: follow
the intent through the mechanism the current version has, and record that you did.

## A deviation carries its reason and its expiry

- **Report a defect where it was made.** An upstream fix reaches everyone; never edit the
  vendored artifact itself.
- **A local workaround names** the defect that caused it and **the condition that deletes
  it** ("when the package ships the fix", "when we move to v5").
- **Delete it in the same change that removes its cause.** A workaround past its cause is
  code nobody can justify.

## Do not build machinery to police the boundary

When the line between ours and theirs keeps moving, enforcement grows to defend it — a token
module, an allow-list of deviations, a conformance suite. **A boundary that needs an
apparatus to hold is the wrong boundary.** The cheap version is one sentence with teeth —
*find the shipped component or example first* — checked in review. Keep a machine check only
against a genuine external truth ("these values must equal the delivered token file"; see
`docs-flow`'s `references/guards.md`).

## Definition of done

1. What was written could not be found already shipped — someone looked where the map says.
2. Every adaptation goes through an extension point, or a comment says why not.
3. Every deviation names its cause and the condition that deletes it.
4. Defects went upstream; the vendored artifact is unedited.
5. No new machinery enforces the boundary.
