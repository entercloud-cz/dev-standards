# Guards — a machine behind a convention

Most documentation rot is caught by a reader. Some never is: an index listing nine of ten
records, an ownership file naming a path that was deleted, a link resolving to nothing.
**Nothing fails, so nobody learns** — and the one place you would trust to enumerate
something quietly under-reports. That, and only that, is the case for a test behind a
document or a convention.

- **Compare against something external and true** — files on disk against the index that
  claims to list them, paths in an ownership file against paths that exist — or against a
  rot you have actually seen. "It would be tidier" is not a reason; an apparatus defending a
  boundary you invented is worse than the drift.
- **Write down what it deliberately does not enforce**, and why. A machine can know that
  somebody decided, not that they decided correctly; saying so stops the next reader
  trusting it for more than it does.
- **Guard against passing vacuously.** A glob that matches nothing passes; so does a parser
  returning an empty list after a format change. Assert that the set being checked is
  non-empty.
- **Prove it can fail before trusting it.** Break the thing on purpose, once, and watch the
  check go red. A guard that has never failed guards nothing.
- **A test double refuses what the real thing refuses.** A permissive fake hides exactly the
  bug the test exists to catch.
- **Denial must be specific.** A check that treats any error as a pass cannot tell "the rule
  works" from "nothing works": assert the exact refusal, and start from a positive control
  that proves the setup is sound.
