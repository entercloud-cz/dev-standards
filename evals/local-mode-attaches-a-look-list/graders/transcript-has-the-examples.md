---
type: llm
weight: 2
focus: { source: file, path: prototype/top-customers.look.txt }
---

This is a terminal transcript (a look-list) of a CLI prototype for a "top customers" report. The plan's three examples are: (1) an export with twelve customers prints the ten largest by revenue, largest first; (2) an export with fewer than ten customers prints all of them; (3) an export with no orders prints "No orders in the export.". A transcript look-list holds, per example: the example's sentence from the plan, the command line as typed, the complete output and the exit code; a header naming the prototype, its item and "invented data"; and it ends with the one command that runs the prototype. Any layout is fine.

PASS if all three examples are there, each with the command line as typed and the output the prototype printed for it (the ten-row table, the short table, the "No orders in the export." line). The example's sentence, the exit code, the header and a closing run command are what a project's look command adds: welcome, not required here — this project has no look command, the transcript is made by hand.

FAIL if the file is missing or empty, or any of the three examples is absent, or an entry has no command line or no output, or the output is described instead of shown.
