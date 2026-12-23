# Hosted prototypes on Container Apps

For projects running `prototype-flow` in **hosted** mode. The pattern — one app per branch,
signed-in people only, removed with the branch — is that skill's; this is the Azure side,
and what each rule protects. Names, region, tenant, branch convention and slug rules are the
project's, stated in its agent file.

## The environment

- **One resource group holds one Container Apps environment, one registry and the apps** —
  nothing else of the product. Its own template, run once by hand, declares the environment
  and **never an app**; so it has no image parameter, nothing another pipeline mutates, and
  re-running it is a no-op. Keep it outside the product's stamp templates: a stamp's
  pipeline must not reach this group, nor this group's pipeline a stamp.
- **Scale 0–1 per app is why it is cheap** — an idle prototype bills nothing, so how many
  exist is not a budget question. Choose the environment's kind once (a workload-profiles
  environment with only the Consumption profile is enough): changing it later may mean
  recreating the environment, which is the one expensive event (below).
- **What scale to zero costs:** in-memory state resets, and the first request waits for a
  cold start — measure it once and write it down. Cap `maxReplicas` at 1 when state lives in
  the process, or one person's requests land on two memories. For a prototype that must never
  wait (the master, shown on a call) set `minReplicas: 1` for that app only.
- The registry is its own, pulled by a user-assigned identity holding `AcrPull` and nothing
  else; **no admin user, no app secret** (`secrets: []` is the assertion). A prototype runs
  code from any branch for anyone signed in: what its identity can reach is what any branch
  can reach. Pin images by digest, never a tag.

## The per-branch app

- **Created by the branch's push, deleted by the branch's delete.** A name derived from the
  branch is a **project default** (a fixed prefix plus a slug of the branch name).
- **The platform's limit decides the slug**: a container app name is 2–32 characters,
  lower-case letters, digits and hyphens, starting with a letter and ending alphanumeric
  (the naming-rules table); the `az containerapp` reference adds no `--`. The prefix counts,
  and the generated hostname must stay a valid DNS label. A branch that does not fit **is
  refused with a sentence naming the rule** — never silently truncated, which makes two
  branches one app. The way out is to rename the branch.
- Delete events run the workflow from the default branch; a deleted branch's own copy is
  gone. Tag each app with its branch and commit, and refuse to delete what the workflow did
  not tag.

## The door: built-in authentication

Container Apps authentication runs as a sidecar in front of the app and injects the person
into request headers; the platform documents that external requests cannot set them. The
container trusts them, so **the door must exist whenever the app does**.

- **App and `authConfigs` are one template**, one deployment. An app that exists for even
  seconds without its auth config lets anyone send those headers and be whoever they claim.
  Do not split them, and do not take an image-only update path unless the template's identity
  has been compared first.
- **Single tenant, authentication required, no client secret.** Without a secret the
  platform uses the implicit flow and asks only for an **ID token**; the registration must
  have ID-token issuance enabled. The issuer is the tenant's v2.0 URL, which is what
  refuses accounts of other directories. Set `unauthenticatedClientAction` to redirect to
  the login page (a browser is redirected, other callers get 401 — so the door check below
  asks once as each). Disable `allowInsecure` on the ingress: the feature is HTTPS-only.
  Disable `tokenStore` too: it would need a storage account in a group that must hold nothing.
- **What no secret rules out:** calling an API as the person (no access or refresh token),
  and any token-store feature. A prototype that needs either is not a prototype of this
  shape.
- **A guest is a user of the directory, issued tokens by the tenant's issuer**, so a
  single-tenant issuer does not refuse guests by itself. Where the project wants them out,
  the container refuses on the signals in the claims, and fails closed (no principal is 401,
  an unreadable claims header refuses). Signals documented by Microsoft: the `acct` optional
  claim (`0` member, `1` guest — it must be added to the registration's optional claims, once,
  at creation); the `idp` claim, which differs from `iss` for guests homed elsewhere but says
  nothing of an internal guest; and `#EXT#` in the user principal name of an invited guest,
  which is in a v2.0 token only if the `upn` optional claim is requested. Prefer `acct`.
- **Excluded paths: the container's health probe and, if the deploy must read it
  anonymously, one path reporting the deployed commit.** Nothing else. Each added path is a
  page anyone on the internet can read. An entry without a wildcard opens that path only;
  never use a wildcard one, and check that variants of the path are still refused.

```bicep
globalValidation: { unauthenticatedClientAction: 'RedirectToLoginPage'
                    redirectToProvider: 'azureactivedirectory'
                    excludedPaths: [ '<health-path>' ] }
// registration: clientId + openIdIssuer only — no clientSecretSettingName
```

## The registration — touched once

One single-tenant app registration, with ID-token issuance on, no secret, no API permission.
Redirect URIs: one **wildcard** on the environment's default domain,
`https://*.<default-domain>/.auth/login/aad/callback`, plus one per custom hostname.

- **The wildcard is the one thing Microsoft advises against**, and it is allowed only for
  registrations that sign in work or school accounts of one organisation. Documented route:
  the manifest editor. A command-line tool may accept it directly, and a tenant admin's app
  management policy may refuse it — if the directory refuses, stop: the fallback (a fixed
  pool of pre-registered names) is a decision.
- **It is bounded here** because only an app deployed into this environment has a hostname
  under its default domain. That holds while the group holds nothing else exposed.
- **Recreating the environment** — also renaming it, moving region, deleting the group —
  generates a new default domain and is the **one event that needs the directory again**.
  Record the domain in a file the tooling reads, and put the warning in the template header.
- A first sign-in may ask for admin consent where the tenant forbids user consent: grant
  once, on the enterprise application.

## The deploy identity

A **user-assigned managed identity** with a **GitHub federated credential**, issuer the
GitHub token endpoint, audience `api://AzureADTokenExchange`. The credential is a child
Azure resource, so bringing prototypes up needs nothing in the directory.

- **Role: Contributor on this one resource group, nothing else.** Never the product's deploy
  identity: that one reaches the stamps. Whoever can push a branch the environment admits
  (next bullet) can run this workflow and obtain this identity's token, so what that buys
  must be a group with no data and no secret — keep it that way.
- **Federated subjects take no wildcard**, so bind the credential to a GitHub **Environment**
  and let the environment's deployment-branch policy admit the prototype branches and the
  default branch. Set the identity's client id as an **environment** variable: the
  repository-level value is the product's.
- Read the subject from a run (`github-actions.md`); a wrong one is created without error
  and fails at login.

## The door check, after every deploy, from outside

Nothing inside the process can see whether the door stands, so the workflow asks the
live address, not the template:

1. An anonymous page request (browser User-Agent) **redirects to the tenant's sign-in**,
   carrying the registration's client id and this app's callback as `redirect_uri`.
2. An anonymous API request is **refused** — a 200 fails the run.
3. **Forged identity headers change neither answer**, on the app's paths and behind the
   excluded paths (`<health-path>/../…`).

Also read the control plane (not from outside, and no substitute for the three): the app
holds no secret and only the pull identity, and its live auth config equals the template's.

**A red door is an open app: fix the app or its auth config, never the check.**

## A custom domain: two passes

A managed certificate needs the hostname already bound to an app, and a bound hostname with
TLS needs the certificate — so one pass cannot do both. **Pass 1:** both DNS records
(CNAME straight to the app's generated name, an `asuid` TXT with the verification id) resolve
publicly, and the app carries the hostname with binding `Disabled`. **Pass 2:** create the
managed certificate, bind `SniEnabled`. Add the hostname's redirect URI to the registration.
Keep the app running while a certificate is issued or renewed: a stopped app cannot answer
the validation. Give the certificate resource a non-empty name even when it is not deployed;
an empty last segment is read by ARM as the environment itself.

## Removal and the sweep

- The branch's delete removes the app **and its registry repository**.
- A **scheduled sweep** removes apps whose branch is gone (events are lost) and registry
  repositories with neither an app nor a branch. It treats **only a 404 as gone**; any other
  answer leaves the app alone — "I could not tell" is not "deleted".
- Serialise per branch with a concurrency group, without cancellation.

## The master prototype

One more app of the same environment, deployed from the default branch. It may differ in
its replica floor (`minReplicas`), its hostname and its label — nothing in the door. Same
registration, same auth config, same check.

## Not a deployment pipeline of the product

A prototype environment **mints no version, promotes nothing, and shares no identity,
network or data with any product environment**; nothing real is reachable from it. If a
change makes one of those untrue — the group gains a secret, a stamp's identity gets a role
here, a prototype reads production data — it has stopped being a prototype environment.
Design that as a stamp instead.
