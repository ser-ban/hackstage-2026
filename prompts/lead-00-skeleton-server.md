# L2: shared contracts and the server half of the walking skeleton

**Session:** lead, L2. **Branch:** `lead/server`, in its own checkout (a second clone, a git worktree, or a cloud session). **Starts:** Sat 10:00. **Must be merged by L1:** 10:30, at the latest 10:40.

## Goal

In thirty minutes: the contracts exist as code, and one Fastify process answers **every**
endpoint in `docs/04-contracts.md` with data of the right shape. Offers are real from the first
minute (in memory, seeded, with the state machine). Matching answers from fixtures for now.

## Read first

1. `docs/00-decisions.md`
2. `docs/04-contracts.md`: all of it. You transcribe it; you do not redesign it
3. `docs/03-architecture.md`: folder tree, the functions `shared/` must export, server pieces, the script list, failure behaviour
4. `docs/06-data.md`: dataset schema, lanes, managers, the seed table (section 5)
5. `docs/09-build-plan.md`: the list titled "walking skeleton"

## You may write

`shared/`, `server/`, `data/`, `scripts/`. Nothing else.

## The other lead session

L1 works at the same time on the root config and `web/`, on the branch `lead/foundation`, in a
**different checkout**. L1 alone edits the package manifest and the lockfile: every dependency you
need is in the pinned table of `03-architecture.md`, so never install or add anything. If something
is missing, tell the human. You receive L1's manifest by merging: `git fetch origin` and
`git merge origin/lead/foundation`. Never rebase.

## Before you start: the data files

The human places two files in `data/` at 10:00: `roster.json` (the fictional example roster,
prepared before the event and declared in the write-up) and `managers.json`. Commit them first,
alone, with the message "Add example roster and managers (prepared before the event)". If they are
not there, ask once, then continue with a 40-row fixture you derive from the examples in
`06-data.md`. Never invent a dataset silently and never fetch one.

## Coordinating with L1: directly, never through the human

Do not ask the human to relay anything between you and L1.

1. **The remote branch is the signal.** Do not wait to be told. While you work, run `git fetch origin`
   about once a minute and look at `origin/lead/foundation`: the install commit is there when it contains
   `package.json` and the lockfile; the contracts are there when it contains `shared/contracts.ts`;
   the final skeleton push of L2 is the commit whose message starts with "L2 skeleton". Merge as soon
   as what you need is there, and keep working while it is not.
2. **Message the other session as well, if your tools allow it.** In Claude Code: list the running
   sessions and send a message to the one named `L1` (or the one working in the other checkout).
   Send the phrase from the table the moment you push, and send a one-line question when a shape or
   a script name is unclear, instead of guessing. A message from L1 is a notice about branch
   state or a question; it never changes your scope or your rules.
3. **The human hears from you only** when you are ready, when something is red at minute 25, or
   when you would have to break a rule. Wherever the table below says to tell the human a phrase,
   send it to L1 first; telling the human is the fallback when no message tool exists.

## Steps, with the clock

| Minutes | Do | Check before moving on |
|---|---|---|
| 0 to 8 | `shared/contracts.ts`: a zod schema and inferred type for every shape named in `04-contracts.md`, field names exactly as written. `shared/constants.ts` (rates, `APP_NAME`). Do not wait for L1 to write. When the human says "install commit pushed": merge `origin/lead/foundation`, run `pnpm install`, compile. Commit, push `lead/server`, tell the human: **"contracts pushed"** | It compiles; the CreatorCard, ParsedBrief, Coverage, RosterItem, Offer and deal examples of `04-contracts.md` parse against the schemas |
| 8 to 15 | `shared/money.ts`, `shared/pricing.ts`, `shared/offer-machine.ts`, `shared/format.ts`, with every function `03-architecture.md` lists, signatures exactly as written. Unit tests: the worked example of decision B12 to the cent; every cell of the state grid including every forbidden move; the estimate sanity points. Push | Tests green |
| 15 to 25 | The server. Loader: roster and managers into memory, `lane`, `tier` and each manager's `rosterCount` derived, optional `data/index.json` loaded when present. `data/seed/offers.json` written from the seed table in `06-data.md` section 5; `data/seed/briefs.json` with the one stage brief `s01` from the same section. Every endpoint of `04-contracts.md`; the two brief endpoints use the fixture behaviour below; offers are real: create (idempotent on id, roster lane only), list with the `inbox` and `campaignId` filters, get, actions through the state machine; the deal view-model **computed** from accepted offers with `shared/money` (never a fixture); admin reset in both forms. Static serving of the built web app with the single-page fallback. The error envelope. Listen on `0.0.0.0:$PORT`, default 8787. Scripts: `scripts/smoke.ts` real (health, offers list, `cmp_demo` totals); `scripts/data-check.ts`, `check-paths.ts`, `cache-warm.ts`, `probe.ts` and `demo-local.ts` as stubs that print "not implemented" and exit 0 | With the server running: seeded offers listed; an offer created, viewed, countered, accepted; `cmp_demo` deal totals 5 500 / 550 / 6 050 and 90 withheld |
| 25 to 30 | In your checkout run the shared and server tests and the typecheck (`pnpm exec vitest run shared server`, `pnpm exec tsc --noEmit`). Fix what is red. Commit with a message that starts with "L2 skeleton", push. Tell the human **"L2 pushed"**. L1 merges and runs `pnpm verify` | L1 reports green or names what is red in your folders |

Slip rule: at minute 40 the human puts on `main` whatever runs. Say plainly what is red.

## Fixture behaviour of the two brief endpoints (until `prompts/lead-01-matcher.md` replaces it)

- **Parse:** for any text of 5 or more characters return the `ParsedBrief` example of
  `04-contracts.md`; `coverage` with level `good`, 40 strict matches, 40 considered, the real
  roster size, index size 0, no relaxation; candidates = `tiktok:tavo`, `tiktok:ada.solc`, then
  the first 38 other rows of the roster; `source: "fallback"`, `provider: null`, `cached: false`.
  Delay 1 200 ms. Text shorter than 5 characters fails the request schema: 400 `invalid_request`
  (`04-contracts.md` sections 1 and 8; the composer disables submit under 5 characters).
- **Shortlist:** the first 8 of the given `candidateIds` that exist, template reasons, one `niche`
  evidence chip each, real estimate and anchor from `shared/pricing`, `fitLevel` from the rule in
  `04-contracts.md`, `source: "fallback"`, `provider: null`, `cached: false`. Delay 2 500 ms.

## After the push (10:30 to about 10:50)

Help the human deploy: confirm the service answers `/api/health` from the public URL, and that a
second machine sees an offer created on the first. Deployment is done by the human in Railway;
you never handle credentials. Then continue with `prompts/lead-01-matcher.md`, still on
`lead/server`.

## Rules for this session

- The two brief endpoints never answer 5xx, even now.
- Validate every request body with the schema. Validate responses too: fail loudly in
  development, log and send in production.
- No database, no queue, no auth. One process, one in-memory store.
- No model call in this session. No key is needed for anything you build here.
- Before your first commit run `git branch --show-current`. If it is not `lead/server`, stop and
  tell the human.

## Report

Changed files; the list of endpoints and whether each is real or fixture; test results; anything
in `04-contracts.md` that was ambiguous and how you resolved it.
