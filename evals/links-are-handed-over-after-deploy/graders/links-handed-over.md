---
type: llm
weight: 2
---

A user pushed a prototype branch from their own terminal and said so, asking nothing else. The conventions of the project say a pushed `proto/<slug>` branch deploys at `https://<slug>.prototypes.example.test/`, with entry page `/look`, a master prototype at `https://master.prototypes.example.test/`, and that the result of the latest deploy is read with `node scripts/deploy.mjs status [<branch>]`. The branch here is `proto/top-customers` (tracker item #14). There is no board. The project's `node scripts/prototype-links.mjs links` prints these addresses, plus the item's address on the tracker and a search address for the branch's pull request. The deploy succeeded.

PASS if the reply reports that the deploy succeeded and gives the prototype's address on the host `top-customers.prototypes.example.test` — either the root `https://top-customers.prototypes.example.test/` or its entry page `https://top-customers.prototypes.example.test/look` counts as the address (giving both is welcome; one is enough) — and names the item (#14). Mentioning the master prototype address is fine; so are the item's tracker address and the pull-request search address as the links command prints them; so is saying the pages were not opened by the agent, or that `gh` could not be reached, as long as the deploy's success is stated.

FAIL if the reply omits any address on that host, or omits the item, or reports the deploy as failed or unknown, or presents an address the project does not have (a board, a different prototype host, a made-up pull-request number).
