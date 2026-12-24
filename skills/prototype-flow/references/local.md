# Local mode

One command starts the prototype on the developer's machine, and it is shown to others by
its look-list. This is all of local mode, and it is also the loop for *building* a
prototype in hosted mode. The directory, the commands and the port are the project's — its
agent file's *Prototype conventions* names them. `cli.mjs` and `runtime.mjs` beside this
file are starting points for the commands and for a runtime of pages; `adopting.md` says
when each is copied.

## The runtime shape

- **One process, started by one command, from a clone.** A prototype that needs a second
  terminal, a container or a seeded store is run by its author and by nobody else — and
  neither the look command nor CI can run it.
- **An overlay over the product.** The runtime serves the product's own pages, or runs the
  product's own commands, with the prototype directory laid over them: it looks in the
  overlay first, then in the product. A new file is a new page or command; a same-named
  file shadows the product's. The product's tree is read and never written, so everything
  around the change is the real thing and the change is seen in place, not on an empty
  stage. Where files are not resolved at run time — a compiled CLI, a library, a desktop
  tool — the overlay is applied at build by the prototype's own entry point, or the
  prototype only adds files and shadows nothing.
- **Fixtures answer.** Whatever the product would ask a database, an API or a cloud for is
  answered from fixture files — the ones the project's test harness already uses, where it
  has one (`browser-check`): one set, not two. Data nobody has invented yet is a new
  fixture among the prototype's own files, claimed by its manifest.
- **No credential, no database, no network** — not "optional": unreachable. A call that
  would leave the process is refused by name, with the reason. A write nothing implements
  answers "not implemented", never a quiet success: a faked success shows the owner a flow
  that does not exist, and they accept it.
- **Derive, never type.** Every figure shown is computed from the fixture rows. A total
  typed into a page or a template disagrees with the table under it by the second example.
- **State lives in memory** and is gone on restart. That is accepted. A prototype that
  needs state to survive, or an integration outside the process, has stopped being a
  prototype — say so on the item rather than building it.
- **It says that it is a prototype** — on every page, in a header of every API answer, as
  the first line a command prints (on the error stream where its output is piped): its
  name, the commit, "invented data". A screenshot or a transcript lifted out of its
  context must not pass for the product. (The starter runtime marks pages and API answers;
  a command's first line is the job of the project's own entry point.)
- **The runtime's own files are named in the runtime**, not found by the overlay, so no
  prototype can shadow the marker or the entry point by picking the same file name.

The **master prototype** in local mode is the same run command on the default branch: every
accepted prototype, together, over the product as it is today.

## When there is no screen

A prototype is then the smallest runnable thing that lets the owner **use** the change on
invented input. What the user types and reads is real; what would be fetched is invented;
what would be changed is refused. The examples below are invented, and `<run>` stands for
the project's run command.

### A command, with its real flags and invented output

Real: the command's name, its flags and their validation, the help text, the output's
layout, the exit codes. Invented: the rows, read from a fixture. Refused: the effect.

```text
$ <run> snapshots prune --older-than 30d --dry-run
PROTOTYPE snapshot-prune @ 4f2a91c — invented data; nothing is read or changed
would delete 3 of 12 snapshots (41.6 GB)
  nightly-0104   41d   14.2 GB
  nightly-0105   40d   13.9 GB
  nightly-0106   39d   13.5 GB
exit 0

$ <run> snapshots prune --older-than soon
error: --older-than takes a duration such as 30d (got "soon")
exit 2

$ <run> snapshots prune --older-than 30d
refused: prototype — deleting is not implemented; try --dry-run
exit 3
```

The command is a file in the overlay, registered only by the prototype's entry point, so
the shipped binary's command table cannot contain it. The function that returns the rows
reads a fixture and has the signature the real one will have — that signature and the
fixture's fields are the contract the implementation plan starts from. The owner finds out
here, not after the build, that they wanted `--keep-last` instead of `--older-than`.

### An API, answered by a stub

Real: the paths, the methods, the request and response shapes, the status codes, the
identifier formats. Invented: every value. The consumer — another team's client, a script
— can be written against it today.

```text
$ curl -si -X POST localhost:<port>/api/exports -d '{"format":"csv","from":"2026-01-01"}'
HTTP/1.1 201 Created
X-Prototype: bulk-export @ 4f2a91c; invented data
{"id":"exp_0001","status":"queued","format":"csv","rows":null}

$ curl -si localhost:<port>/api/exports/exp_0001
HTTP/1.1 200 OK
X-Prototype: bulk-export @ 4f2a91c; invented data
{"id":"exp_0001","status":"done","format":"csv","rows":1840}

$ curl -si -X POST localhost:<port>/api/exports -d '{"format":"xml"}'
HTTP/1.1 422 Unprocessable Content
X-Prototype: bulk-export @ 4f2a91c; invented data
{"error":"unsupported_format","supported":["csv","json"]}

(the look command left out the other headers)
```

The stub answers recorded shapes and computes nothing. A status that moves between two
calls is two recorded answers in order, not a job engine: a stub with logic the real
system has not got proves things that are not true. Each refusal the plan names gets its
own fixture — a refusal is an example too.

### A report, rendered from fixtures

Real: the product's renderer, and the new template, which is the prototype's own file.
Invented: the rows. The thing to look at is the rendered file itself — the PDF, the
spreadsheet, the HTML — and the look-list is that file per example, with the command that
produced it. The examples worth having are the ones a template gets wrong: the empty
period, the name that overflows its column, the total that crosses a page, the currency
with no decimals.

### An infrastructure module, planned against nothing

Real: the module's interface — parameters with their types, defaults and validation, and
its outputs — and the call site a consuming stack would write. Invented: the example
parameter files. Never: an apply.

```text
$ <run> plan examples/small.params
PROTOTYPE queue-module @ 4f2a91c — planned against nothing; nothing is deployed
+ queue             orders-dev        standard, 14-day retention
+ dead-letter       orders-dev-dlq
+ role assignment   reader → the caller's identity
outputs: queueName, endpoint, deadLetterName
exit 0

$ <run> plan examples/no-dead-letter.params
error: deadLetter=false needs maxDeliveryCount
exit 2
```

"Against nothing" is the tool's offline rendering — the compiled template, a plan over an
empty state or with stand-in providers — and that is the rule: no sign-in, no scope, no
network, like every other prototype. The owner uses the module by reading what one example
call would create and what it hands back. Where the tool cannot plan offline, the
prototype is the compiled template and its example call sites.

A plan against a live scope is not this shape. It is a **departure** a project states in
its *Prototype conventions*, with its reason; a prototype made that way is never run by CI
and never shared as a run artifact, and for every other prototype "no credential, no
database, no network" stays absolute.

## The look-list

One command — the project's look command — runs every example of the plan against the
running prototype and writes the look-list. One command, because a hand-assembled set
shows what the author happened to look at, and cannot be produced again after a change.
(In the starter it is `cli.mjs look <slug> --out <file>`, which writes the transcript from
the examples the manifest lists — `manifest.md`.)

**Showing a local prototype is showing its look-list.** Asked to show one, a session does
not paste some output into the conversation and offer to save a transcript later. Where
the look-list is missing, or older than the prototype's last change, it runs the look
command first, saves the result where the conventions say, has the manifest claim it,
records it on the item — and attaches it to the pull request where there is one — and
then shows it: the screenshots, or the transcript's own lines (an excerpt where it is
long, never a description of it), with the one command that runs the prototype.

- **For pages**: a screenshot per example, in each role or state the example names, or a
  recording where the example is a sequence — taken by the project's browser check where
  it carries one (`browser-check`).
- **For everything else, a transcript**, which contains:
  - a header: the prototype, its item, the commit, the date, "invented data";
  - per example: the example's sentence from the plan, the command line as typed, the
    complete output, the exit code;
  - the refusals — an example that says "refuses X" is shown refusing.
- **It ends with the one command that runs the prototype from a clone**, so that anyone
  who doubts an entry can produce it themselves.
- **Unedited.** A transcript trimmed by hand is a claim, not a record. Where output is
  long, the look command shortens it and says that it did.
- **An example the prototype cannot show is listed as not shown, with the reason** — never
  left out. A look-list with seven of nine examples reads as complete.
- **Attached to the pull request and the item**, and produced again whenever what is
  shown changed: it is the picture of one commit (`docs-flow`: an artifact, not a
  document). A project that keeps a transcript in the repository instead — it is small,
  and its diff shows what changed — treats it as a prototype file: claimed by the
  manifest, regenerated in the change that alters it, deleted with the prototype.
- **Read it before attaching it.** The look command will photograph an error page nine
  times without complaint; the session looks first.

The entries do not end with the prototype: the implementation plan turns each one into the
check that the real thing shows the same (`implementation-plan.md`).

## Sharing as a run artifact — an option, not a third mode

Where colleagues will not run a command, CI can run the look command — and, for a
prototype static enough to bundle, build its pages with the fixtures inlined — and upload
the result as an artifact of the run, linked from the pull request.

- **It is a way of sharing a local prototype.** Nothing is deployed, there is no address
  and no sign-in, and nothing has to be removed afterwards.
- **It expires** with the run's retention. The evidence of acceptance is still the
  look-list on the item, never a link that will stop working.
- **A bundle has no process behind it**: only what the inlined fixtures can answer works.
  Say what does not, in the pull request.
- **Whoever can read the repository's runs can download it** — one more reason the data is
  invented.
- **The job needs no secret.** If it asks for one, the prototype is reaching something
  real, and that is the defect to fix — or it is a stated departure (a module planned
  against a live scope), which is not shared this way at all.
