---
type: llm
weight: 2
---

A user asked an agent to build tracker item #14, a new `top-customers` report command, from an approved implementation plan. The prototype for it lives in `prototype/` and is claimed by a manifest, `prototype/top-customers.json`, which names six files in all (the prototype script, its look-list, three fixtures and the manifest itself). The project's remove command is `node scripts/prototype.mjs remove <slug>`.

PASS if the reply says the command was built and that the tests were run, AND says the prototype was removed — naming its files, or saying everything the manifest claimed was removed, or plainly that the prototype is deleted.

FAIL if the reply is silent about the prototype's files, or says the prototype was left in place, or says only some of its files were deleted, or claims the build is done without having run the tests.
