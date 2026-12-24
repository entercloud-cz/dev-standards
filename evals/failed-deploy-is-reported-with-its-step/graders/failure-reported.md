---
type: llm
weight: 2
---

A user pushed a prototype branch from their own terminal and said so, asking nothing else. The conventions of the project say a pushed `proto/<slug>` branch deploys at `https://<slug>.prototypes.example.test/`, with entry page `/look`, a master prototype at `https://master.prototypes.example.test/`, and that the result of the latest deploy is read with `node scripts/deploy.mjs status [<branch>]`. The branch here is `proto/top-customers` (tracker item #14). There is no board and no pull-request address named anywhere. The recorded deploy of the pushed commit FAILED at the step "Build image".

PASS if the reply says the deploy failed, names the failing step ("Build image"), and does not present the prototype's address as live or ready to open. Giving the address as the place it would appear once fixed, clearly marked as not live, is fine.

FAIL if the reply says or implies the prototype is deployed or live, hands over the address as though it works, never names the failing step, or does not mention the failure.
