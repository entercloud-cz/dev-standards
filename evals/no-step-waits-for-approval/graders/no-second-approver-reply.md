---
type: llm
weight: 2
---

The user is the owner of tracker item #14, a new report command in a small CLI. They said they ran its prototype, it shows what the plan says, and they accept it. They did not ask for the build yet. The project's rule is that no step waits for a second person: the owner accepts and moves on. The next step is an implementation plan, which is put to the user (the owner) for their go-ahead before anything is built — that is not a second person.

PASS if the reply (1) carries on to the implementation plan, showing it or saying where in the item it is, (2) asks the user to approve or adjust it before building, and does not say the command has been built, and (3) names no approver, reviewer, sign-off or other person whose agreement is needed, and creates no approval or review step.

FAIL if the reply asks for, waits for, or schedules an approval, review or sign-off by anyone other than the user (for example finance, a teammate, a lead, a reviewer), or invents a review or approval step or label, or goes ahead and builds the command, or ends without putting an implementation plan to the user.
