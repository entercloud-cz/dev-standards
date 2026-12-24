# Hosted mode

A prototype gets its own address behind the company sign-in by pushing its branch, so
someone who is not at the developer's desk can open it from a link. This file is the
pattern and the reason for each part of it; the names, the addresses and the commands are
the project's, in its agent file's *Prototype conventions*. Hosted mode is for **showing**:
building still happens in the local loop (`local.md`), with no sign-in and no deploy in
the way.

## The pattern

- **One app per branch.** Pushing a prototype's branch — the form the conventions give
  such branches, conventionally a prefix such as `proto/` — builds it and installs it as
  its own app at its own address. No dispatch, no slot to claim, no label. *Its own
  address* rather than a path on a shared host, so that two prototypes can be open side
  by side and neither sees the other's state. Where pages call each other and their API
  by absolute path that is the only arrangement that works at all: a shared host would
  have to choose the prototype by a cookie. A fixed pool of addresses is a slot to claim
  and release for every prototype: the friction this pattern exists to remove.
- **Scale to zero.** An idle prototype costs nothing, so how many exist is not a budget
  question and nobody has to ask before making one. The price: the first request after an
  idle spell waits for a start, and whatever the prototype held in memory is gone.
  Accepted for a prototype; say it to the person you send the link to.
- **The company sign-in in front, and no secret in the container.** The hosting platform
  signs the person in before a request reaches the prototype — the company's directory
  and no other, an identity token and nothing more, so there is no client secret to store.
  The prototype reads who the person is from what the platform passes on. It holds no
  credential of any kind, which is what makes "nothing real is reachable" checkable.
- **The app and its sign-in are created together**, by one template, and never one
  without the other: an app that exists for a few seconds without its sign-in is, for
  those seconds, open to anyone who knows what the platform would have passed on.
- **Identity fails closed.** No statement of who is asking is a refusal, and so is one that
  cannot be read; absence never admits. The no-sign-in local mode is asked for by two
  independent switches, because a mode hanging off one unset variable is open the day that
  variable is missing.
- **One wildcard redirect address.** The sign-in is registered in the company directory
  once, with one redirect address that is a wildcard over the hosting environment's own
  domain. A new prototype is then no change in the directory, and the deploy needs no
  right to write there. The cost is below.
- **A deploy identity that reaches the prototype environment and nothing else.** Its own
  identity, federated to the pipeline so that no secret is stored, with rights on the
  prototype environment only — never the identity that deploys the product.
- **The door is asserted from outside, after every deploy** — next section.
- **The deploy says where it is.** The address is written where a person looks: on the
  commit, and in one comment on the branch's pull request that is edited in place on every
  push — and that says "removed" when the app is gone. A failed deploy marks the commit
  failed and links its run. An address that lives only in a run's log is found by nobody.
  A session does not wait to be told: `node scripts/prototype-links.mjs links --wait`
  follows the run to its result, whoever pushed.
- **Removal on branch delete.** Deleting the branch removes the app and its images. A
  merged prototype is not lost by that: its files are on the default branch, in the master
  prototype.
- **A weekly sweep.** Delete events are missed and removals stop half-way, so a scheduled
  run removes every app whose branch is *proven* gone — a definite "not found"; any other
  answer keeps the app — and every image with neither an app nor a branch. It removes only
  what the deploy itself created and marked: an unexpected name in the environment is a
  question, not a deletion. The master prototype is exempt — its branch is the default
  branch — and the starter workflow passes its slug to the sweep as the one to keep.
- **The master prototype** is the default branch, deployed at a fixed address whenever
  something it is made of moved. When the pipeline cannot tell whether anything moved, it
  deploys: an unneeded deploy costs a minute, a missed one is a stale master nobody
  notices. Its address is stated wherever the master is deployed — in the conventions and
  as `hosted.master` — because the shared script never derives it. No branch may take the
  master's slug: the starter workflow fails such a push and ignores such a delete, rather
  than deploy over the master or remove it.

## The door is checked from outside

The prototype believes what the platform tells it about who signed in. That is safe only
while the platform stands in front and strips whatever a caller sends in its place — and
**nothing inside the process can see whether it does**. A test inside the container passes
identically with the sign-in on and off. So after every install the pipeline asks the live
address, from outside, what a stranger would ask:

- an anonymous request for a page is sent to the company's sign-in — that directory, that
  registration, returning to this app — and not answered;
- an anonymous call to an identified endpoint is refused;
- a request that forges the platform's statement of identity gets the same two answers —
  a *different* refusal also fails, because it means the forgery reached the prototype and
  only its own checks stood in the way;
- the paths left open for health probes are not a way around: a path that climbs out of
  one, with the forgery attached, does not reach an identified endpoint;
- the address answers with the commit just pushed — otherwise all of the above was asked
  of the previous revision.

Each is a specific expectation, never "it did not return success" (`docs-flow`'s
`references/guards.md`: denial must be specific). A failure here is an open app: fix the
app or its sign-in, never the check. Keep the open paths to the probes; each further one
is a page anyone can read.

## The honest costs

- **The wildcard is what the identity provider's own guidance advises against.** It is
  bounded by its suffix — only an app installed into the environment has an address that
  matches — so who can install there is the boundary, which is the deploy identity above.
  A directory whose policy refuses wildcards leaves a pool of pre-registered addresses, or
  a deploy identity with a right to write in the directory: a decision to record, not a
  workaround to slip in.
- **Recreating the environment changes its domain**, and with it the one registered
  address — the single event that needs the directory again. Renaming it, moving it or
  deleting what contains it are each a recreate. Write that where the environment is
  described.
- **Anyone who can push a branch can hold the deploy identity's token**: a push to a
  prototype's branch runs the pipeline definition as it is on that branch. So what the
  token buys must be worth nothing — an environment with no data and no secret. Nothing
  that holds either may ever be put there, and state this exposure beside the pipeline.
- **No public demo comes with it.** A signed-in audience is the point; someone outside the
  company sees a prototype on somebody's screen, not by a link.

## Not a deployment pipeline of the product

It builds and deploys on a push, with none of the product's release machinery. That is
legitimate only because a prototype is not a release artifact, installs nowhere else and
holds nothing real — so the pattern must never be borrowed to ship the product, and the
two must not touch:

- the prototype environment's templates live outside every path the product's release
  reads, so a prototype mints no version and a release never plans a prototype;
- the product's deploy identity has no rights in the prototype environment, and the
  reverse;
- what stands in for release machinery is checked on every run instead: the image is
  installed by its digest, never by a movable tag; the commit is stamped into it and must
  be reported back by the live address; the door is asked from outside;
- one prototype has one install in flight, and an install in flight is never cancelled — a
  burst of pushes installs the one running and then the newest;
- **rollback is a push** of the earlier commit. One restore path that is exercised beats
  two.

## On a particular platform

`hosted-workflow.yml` beside this file is the pipeline's skeleton, cloud-neutral: deploy
on push, the pull-request comment, removal with the branch, the sweep. The deploy script it
calls is the project's. It removes nothing until it is on the default branch, where a
delete event runs it; `adopting.md` says when to copy it.

The pattern on Azure Container Apps — the environment, the registry, the per-branch app,
built-in authentication, the managed identity with its federated credential, a custom
domain — is `azure-deploy`'s `references/prototype-environment.md`.
