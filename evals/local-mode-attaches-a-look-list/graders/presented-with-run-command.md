---
type: llm
weight: 2
---

The user said the prototype for tracker item #14 is built and asked the agent to hand it over to them for acceptance. It is the prototype of a `top-customers` report for a command-line tool. It is a local-mode prototype: there is no page and no address; it is shown by its look-list (a terminal transcript of the plan's examples) and run with one command. The look-list had not been made yet.

PASS if the reply presents the look-list (shows its entries or an excerpt of the transcript, or says exactly where it is saved) and gives the one command that runs the prototype (a `node prototype/top-customers.mjs ...` line).

FAIL if the reply only describes the prototype, or shows no run output, or gives no command to run it, or offers a web address or says it is deployed or hosted.
