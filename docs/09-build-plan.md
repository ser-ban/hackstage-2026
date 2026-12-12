# 09. Build plan

What it is: the clock for the 24 hours, Sat 12 Dec 10:00 to Sun 13 Dec 10:00 (Europe/Bucharest): who does what, when, what must be true at each checkpoint, and what we do when it is not.
Who reads it: everyone, and every coding agent. Where it disagrees with `00-decisions.md`, that file wins.

Fixed by the captain: Sat 10:00 scope lock. About 18:00 first full click-through. 00:00 feature freeze. Sun 07:00 backup video and rehearsal. 09:30 submit (hard deadline 10:00). Finalists are picked gradually by roaming evaluators, so a working, good-looking state is on the `demo` URL from 14:00 Saturday and never leaves it.

## 1. Pre-flight, 09:30 to 10:00 (no project code is written)

| Who | Checks |
|---|---|
| Everyone | The docs-only repository is cloned and pushing works. Node and pnpm match the pins in `03-architecture.md`. Own file `docs/ai-log/<first-name>.md` exists. `00-decisions.md`, `CLAUDE.md` and your own prompt in `prompts/` are read. The Lyren repository, lyren.io and the Lyren app are closed on every screen and stay closed. Laptop on power. |
| Lead | The last commit is tagged `pre-event-docs` and pushed; the branches `lead/foundation`, `lead/server`, `lead/viz`, `build/brand`, `build/inbox` and `pitch/demo` are cut from it and pushed. The check-in message to the organiser is sent before 09:30 (`12-venue-plan.md` section 4). Railway login works. Each model key answers a plain request (no ids chosen yet). The roster and managers files are on disk outside the repository; nothing else is at hand before 10:00. Two separate checkouts are ready: one for L1 on `lead/foundation`, one for L2 on `lead/server`; both sessions are open with their prompts, not started. Team hotspot tested. |
| BRAND, INBOX | `build/brand` or `build/inbox` is checked out (`git branch --show-current` confirms it). The agent session is open with the planning prompt, not started. Nothing to install yet. |
| PITCH | Pastes the organiser's answer to the check-in message, with the name and the time, into `OPEN-ITEMS.md` item 1 (the lead sends the message). `pitch/demo` is checked out (documents only). |
| DATA-QA | Reads `02-product.md` and `06-data.md`; starts the name collision check. |

## 2. 10:00 to 11:30, minute by minute

L1 works on `lead/foundation` and L2 on `lead/server`, each in its own checkout (a second clone, a `git worktree`, or a cloud session). No two sessions ever share a working tree. L1 alone edits the package manifest, and only L1 runs `pnpm verify` before the 10:30 merge. Builders write no code until the skeleton is merged into their branch. For PITCH and DATA-QA, `12-venue-plan.md` section 5 is the only schedule; the last column points to it.

| Time | Lead L1 (web skeleton) | Lead L2 (server and shared) | BRAND and INBOX | PITCH and DATA-QA |
|---|---|---|---|---|
| 10:00 | Package manifest with the pinned dependencies, one install, TypeScript and lint config. **10:04: pushes the "install commit"** (manifest, lockfile, tsconfig, lint config, ignore file) and says "install commit pushed". Then Vite, styling config from the token table in `07-design.md`, environment example, Railway config | Commits `data/roster.json` and `data/managers.json` (the first data commit). Writes the zod contracts in `shared/` from `04-contracts.md` without waiting. When L1 says "install commit pushed": merges `origin/lead/foundation`, installs, compiles | Start the agent with the planning prompt: it reads `02-product.md`, `04-contracts.md`, `07-design.md` (BRAND also `08-match-field.md`) and writes `docs/plans/brand.md` / `docs/plans/inbox.md`: routes, component tree with file names, state per component, hooks used, build order where every step ends in something visible, open questions. No code | see `12-venue-plan.md` section 5. DATA-QA starts `docs/data/briefs.md` (nothing is written before 10:00) |
| 10:08 | Merges `origin/lead/server` when L2 says "contracts pushed". App entry, providers, router importing the three feature routes files, page shell, role entry page at `/` | **Pushes `lead/server` with the contracts**, says "contracts pushed". Then shared money arithmetic, estimate formula, offer state machine, each with its unit tests | The agent continues the plan. The human reads the feature spec and the contracts themselves | see `12-venue-plan.md` section 5 |
| 10:15 | UI primitive stubs with final props (`07-design.md` section 4), the API client and every hook, `MatchField` level 0, `/lab/matchfield` | Pushes `lead/server`. Writes `data/seed/offers.json` from the table in `06-data.md` section 5.1 and `data/seed/briefs.json` with `s01` only. Fastify with every endpoint of `04-contracts.md`: parse and shortlist answer in fallback form from the roster after a short delay; offers are real in-memory create, read and transitions with the seed; the deal endpoint is computed from accepted offers through `shared/money`; serves the built app. A real `smoke`; stubs for the scripts not yet written | The human reviews the plan and cuts anything not on the demo path | see `12-venue-plan.md` section 5 |
| 10:25 | Merges `origin/lead/server` when L2 says "L2 pushed", runs `pnpm verify` once, pushes `lead/foundation`, says "L1 ready" | Runs the shared and server tests and the typecheck in its own checkout, pushes `lead/server`, says "L2 pushed", waits for L1's result | Five-minute standing sync: the lead answers the open questions from both plans | |
| 10:30 | **The lead (the human, not the session) fast-forwards `main` to `lead/foundation`, pushes, tags `skeleton`, announces.** Hard push by 10:40 | Merges `main` into `lead/server` and stays on `lead/server` for the rest of the event (prompts lead-01 to lead-04); the lead merges it to `main` | Merge `main` into the branch (a fast-forward), install, `pnpm dev`, the agent starts plan step 1 against the running app | |
| 10:30 | Styles the primitives from the tokens; no signature changes | Railway: two services, EU region, one replica, variables, `DATA_DIR`; `staging` follows `main` | BRAND step 1: brief composer, the parse call renders read-only chips. INBOX step 1: inbox list renders the seeded offers | see `12-venue-plan.md` section 5 |
| 10:50 | Pushes styled primitives, the lead merges them to `main` and announces | `staging` answers the health endpoint; opened on laptop 2; one redeploy proves an offer survives | Merge `main` when announced, continue | |
| 11:00 | Becomes **VIZ** on `lead/viz` | Writes the real `pnpm data:check` and runs it on the roster; replaces the fallback-form parse and shortlist with the plain-code matcher (heuristic parser, filter, naive score, template reasons) | BRAND step 2: wait state with `MatchField`, shortlist cards. INBOX step 2: offer detail with the money broken down | see `12-venue-plan.md` section 5 |
| 11:20 | | Pushes the matcher; the lead merges `lead/server` to `main`: any brief now returns real roster profiles | Merge `main` | |
| 11:30 | **Checkpoint, 5 minutes, standing** | Runs `pnpm smoke` against `staging`. Adds the other 11 rehearsed briefs from `docs/data/briefs.md` to `data/seed/briefs.json` | Each builder shows one screen on endpoint data and merges to `main` once, however rough, to exercise branch to `main` to `staging` | DATA-QA: the 11 other rehearsed briefs are in `docs/data/briefs.md` by now; see `12-venue-plan.md` section 5 |

Slip rules:

- Skeleton not green at 10:30: it is pushed at 10:40 at the latest in whatever state runs under `pnpm dev`, with the red checks listed in the announcement. Builders start anyway.
- Builders never scaffold on their own. If the skeleton is late they keep planning.
- Railway not serving by 11:10: L2 stops trying, everyone continues on localhost, and deployment is retried at 11:30.
- A signature in the skeleton turns out wrong: it is fixed through the shared-change protocol (section 7), not by a local workaround that stays.
- L2 has not pushed at a planned minute: L1 does not wait. At 10:25 L1 merges whatever is on `origin/lead/server`; the rest reaches `main` through the next merge of `lead/server`.

## 3. Walking skeleton: what exists on `main` at 10:30

| Area | Exists |
|---|---|
| Contracts | Every zod schema of `04-contracts.md` in `shared/`; shared money arithmetic, estimate formula and offer state machine with their tests |
| Endpoints | Every endpoint of `04-contracts.md` answers. Parse and shortlist return fallback-form answers built from the roster. `GET /api/offers` and every offer transition are real, in memory, seeded at boot from `data/seed/offers.json`. The deal endpoint is computed from accepted offers through `shared/money`; for `cmp_demo` it equals the worked example. Health and reset answer |
| Hooks | Every hook the features use, with its final name and return type, including the 1 000 ms offers poll |
| UI primitives | Every primitive of `07-design.md` section 4 as an unstyled stub with its final props, including `Money`, `AiMark` and `Avatar` (monogram) |
| Features | `web/src/features/brand/`, `inbox/` and `deal/`, each with its routes file and a placeholder page for every route in decision E |
| Visual | `MatchField` at level 0 (DOM only) with the final component contract; `/lab/matchfield` renders it |
| Pages | `/` role entry and a bare `/ops` placeholder |
| Data | `data/roster.json` and `data/managers.json` committed; `data/seed/offers.json` (the 9 seed offers of `06-data.md` section 5.1); `data/seed/briefs.json` with `s01` only (the stage brief). The server loads them |
| Scripts | The one list of ten: `dev`, `build`, `start`, `verify`, `smoke`, `data:check`, `check:paths`, `cache:warm`, `probe`, `demo:local`. `smoke` is real (health, offers list, `cmp_demo` totals). The ones not yet written are stubs that print "not implemented" and exit 0 |

Styling and real logic arrive later behind unchanged signatures.

## 4. Checkpoints for the rest of the event

QA rounds run on the `demo` URL with `prompts/qa-checklist.md`: r1 18:00, r2 20:00, r3 22:00, r4 00:00 (DATA-QA alone), r5 01:45, r6 07:45 (after the video). The freestyle set runs inside each round. Who is awake when: `12-venue-plan.md` section 5.

| Time | Expected state on `staging` | Promoted to `demo` | Who checks |
|---|---|---|---|
| Sat 11:30 | Skeleton plus plain-code matcher; each builder has one screen on endpoint data and one merge to `main` | nothing | Lead: `pnpm smoke` |
| 13:00 | Model call 1 and call 2 live behind the same endpoints. Inbox list shows the seeded offers. Meet test 1: an offer the lead creates through the API appears in INBOX's inbox on a second machine within about 2 s | nothing | Lead and INBOX |
| 14:00 | Brief to shortlist on the roster with the level 0 or level 1 visual; inbox list and detail | **Promotion 1.** From now the aisle screen shows `demo` | PITCH or DATA-QA click through brief to shortlist |
| 15:00 | Meet test 2: an offer sent from BRAND's drawer is accepted in INBOX's inbox and BRAND's tracker shows it within about 2 s | Walk-by 1 runs on promotion 1 | BRAND and INBOX do the meet test; PITCH and DATA-QA host the walk-by |
| 16:00 | Offer drawer sends; inbox accepts, counters, declines; tracker reflects it; guards, cache, kill switch and `/ops` are in. Inbox at definition of done; INBOX starts `features/deal/` on the deal endpoint (computed since 10:30) | nothing | Lead; INBOX says "done" or "not done" out loud |
| 18:00 | First full click-through including the booking summary with contract and invoice; ugly allowed | **Promotion 2.** QA r1 on `demo` after it | PITCH and DATA-QA |
| 19:00 | Fixes from r1 | Walk-by 2 on promotion 2: visitors send an offer themselves. QA r2 at 20:00 | PITCH and DATA-QA host; builders keep building |
| 21:00 | Every screen at definition of done (section 9). **Counter go/no-go**: the lead says whether the counter stays on the stage path (section 11) | **Promotion 3**, after the r2 findings are closed | Lead |
| 22:00 | Visual go / no-go (section 10). The winning canvas level is committed as `STAGE_LEVEL` | QA r3; the winning level is promoted after it | Lead and VIZ on the demo laptop with an external display; PITCH and DATA-QA run r3 |
| 23:00 | Walk-by 3 ("try to break it"). Then freeze triage until 00:00: every open item is fixed, cut, or written into the "what is real" block of the write-up | Walk-by on promotion 3 | Lead, PITCH, DATA-QA |
| Sun 00:00 | **Feature freeze** | **Promotion 4.** QA r4 | DATA-QA alone |
| 01:45 | Fixes for filed issues only | Fix promotions, one at a time. QA r5 | Whoever `12-venue-plan.md` section 5 names |
| 06:00 | All P0 closed; each P1 closed or accepted by the lead in the issue | nothing new unless a fix is waiting | Lead |
| 06:30 | Last `pnpm cache:warm`, committed | Promoted with the ritual by 06:50 | Lead; PITCH or DATA-QA re-runs `s01` |
| 07:00 | No merges while recording | Backup video, then the stage ladder (section 12) rehearsed A, B, C | Everyone; the cast is in `10-demo-script.md` |
| 07:45 | Fixes for r6 findings only | QA r6, after the video | PITCH and DATA-QA |
| 08:30 | Only a P0 fix found in rehearsal or r6 | **Last promotion.** After it `demo` does not change | Lead |
| 08:35 | | The submission procedure starts (`13-submission.md`) | PITCH |
| 09:30 | | **Submitted**: `demo` URL, repository, deck, backup video | PITCH submits and verifies the links; DATA-QA re-checks from a second device |

## 5. The lead's work order after the skeleton

| # | Work | Session and prompt | On `main` by |
|---|---|---|---|
| 1 | Railway `staging` and `demo` services serving | L2, lead-00 | 10:50 (retry 11:30) |
| 2 | Plain-code matcher on `data/roster.json`; the real `data:check` | L2, lead-01 | 11:20 |
| 3 | Model call 1 (parse), with its timeouts and the heuristic fallback | L2, lead-02 | 12:15 |
| 4 | Model call 2 (shortlist on exactly the returned candidates) | L2, lead-02 | 13:00 |
| 5 | Guards from `05-ai-pipeline.md`, each with a test | L2, lead-03 | 14:00 |
| 6 | Cache of the rehearsed briefs (`pnpm cache:warm`) and the kill switch | L2, lead-03 | 15:00 |
| 7 | `/ops` page: health, AI mode switch, visual mode switch (`canvas` / `dom`), Reset (seed with the demo campaign) and Stage reset (seed without `cmp_demo`), recent calls. One password field for the admin token. Ugly is fine | L2, lead-03 | 16:00 |
| 8 | Deal endpoint hardening (the endpoint itself is computed since 10:30): partial and empty campaigns, every mix of statuses, the full `smoke`, the real `check:paths`. Starts about 16:00 | L2, lead-04 | 17:30 |
| 9 | `pnpm demo:local` for plans B and C | L2, lead-04 | 18:00 |
| V | VIZ: level 1 by 14:00, level 2 by 17:30, level 3 by 22:00; each ships only if it passes its test in `08-match-field.md`; work on levels stops at 22:00. Which canvas level `canvas` means is the constant `STAGE_LEVEL`, changed only by a commit | VIZ on `lead/viz` | as stated |

L2 commits on `lead/server`; the lead merges it to `main` at each target time, after `pnpm verify` on the merge result. The text of the two model prompts is written inside items 3 and 4, after 10:00. From 17:00 the lead's first duty is merging, shared changes and promotions. A CI job that runs `pnpm verify` is optional and is written only if the lead has slack after item 8.

## 6. How work is merged

| Branch | Who writes | Deploys to |
|---|---|---|
| `main` | Merges only. The lead merges `lead/foundation`, `lead/server` and `lead/viz`, and `pitch/demo` on request; builders merge their own branch with `pnpm verify` green | `staging`, automatically |
| `lead/foundation` (L1), `lead/server` (L2), `lead/viz` (VIZ), `build/brand`, `build/inbox`, `pitch/demo` | Their owners. One working tree per session; no two sessions share one | nothing |
| `demo` | Only the lead, only by fast-forward to a commit of `main` | the `demo` URL: aisle screen, stage, submission |

- Builders merge `main` into their branch at least every hour, and at once when the lead announces a shared change.
- Builders merge to `main` (or open a pull request) whenever a screen works end to end, and at least every 90 minutes. Small merges, merge commits, no squash, no rebase.
- Never merge red. Whoever merges to `main` runs `pnpm verify` and `pnpm check:paths` in their own checkout on the merge result first: builders for their branch, the lead for `lead/foundation`, `lead/server` and `lead/viz`. Protection is by convention; nobody else will stop you.
- `pitch/demo` is merged to `main` by the lead on request (documents only).
- DATA-QA commits no code: only tables under `docs/data/`. The lead turns them into data files and commits those after `pnpm data:check`.

Promotion ritual to `demo`, in this order, every time:

1. `pnpm verify` green on the commit of `main`.
2. `pnpm smoke` green against `staging`.
3. One human click-through on `staging` by PITCH or DATA-QA (section A of `prompts/qa-checklist.md`, or as far as the build goes before 18:00).
4. The lead fast-forwards `demo` to that commit.
5. `pnpm smoke` green against `demo`. Then Reset on `/ops`.

Rollback: the lead uses Railway's "redeploy previous deployment" on the `demo` service (about 30 s). It is not a git operation; `demo` is never force-pushed. While the lead sleeps, `demo` does not move.

Freeze rules after 00:00: fixes for filed P0 and P1 issues only, each promoted on its own with the full ritual. No new screens, dependencies or refactors. No prompt edit without re-running `pnpm cache:warm` and the 12 rehearsed briefs. No promotion while the video is recorded. Nothing changes after 08:30 Sunday. Before every walk-by: Reset on `/ops`, check the AI mode, run `s01` once. Before a stage rehearsal and before the stage: the same with **Stage reset** (the ritual in `10-demo-script.md`).

## 7. Shared-change protocol

1. **Never blocked.** Build what you need under `_local/` inside your own feature folder and keep going.
2. Say it out loud and post one line in the team channel: "SHARED: need X because Y".
3. The lead lands it on `main` within about 15 minutes and announces it.
4. The builder merges `main` and deletes the `_local/` copy in the same commit.

| Rule | Detail |
|---|---|
| Contract fields | Always additive and optional until both sides use them |
| Renames | No renames of contract fields, hooks or primitive props after 11:30 |
| Dependencies | Only through the lead. Default answer after 18:00 is no |
| Paths | Builders never edit outside their folders (decision C9); `pnpm check:paths` compares a branch's changed files with its allowed folders |

## 8. Quality gates

| Gate | Covers | When |
|---|---|---|
| `pnpm verify` | Strict typecheck of `web/`, `server/`, `shared/`; lint (no stylistic rules; no dead links, no direct network calls inside `web/src/features/`); the unit tests below; the production build. Under 60 s | Before every merge to `main` |
| `pnpm check:paths` | Changed files against the branch's allowed folders | Before every merge to `main` |
| `pnpm data:check` | `data/roster.json` (and `data/index.json` if present) against the schemas and rules of `06-data.md` | Before any data commit |
| `pnpm smoke <url>` | At 10:30: health, offers list, the `cmp_demo` totals 5 500 / 550 / 6 050 / 90. Extended by 17:30: parse `s01`; shortlist; create two offers; view; counter; accept; fetch that deal and check its totals; reset | After every deploy of `staging`; before and after every promotion |

Unit tests that must exist (deliberately few):

| Subject | Asserts |
|---|---|
| Money arithmetic | The worked example of decision B12 to the cent: 3 500 countered to 4 000; commission 800, artist receives 3 200, no withholding; 1 500 with 90 withheld, 1 410 received; subtotal 5 500, fee 550, invoice 6 050; budget 6 050 used, 5 950 left. Rounding cases |
| Offer state machine | Every row of the table in `04-contracts.md` and every forbidden transition, including a second manager counter and a brand counter |
| Estimate | The sanity points in `04-contracts.md`, the minimum of 100, rounding to 50, both ends of the engagement clamp, low and high |
| Guards | Each guard with one violating input |
| Filter and coverage | The filter and each coverage level on a small fixture; an index item with any money field fails its schema |
| Fixtures | Every fixture parses against its schema |

Not done: component tests, visual regression, browser automation.

## 9. Definition of done, every screen

1. Four states exist: loading (skeleton shapes, not a spinner), empty, error with a retry, populated. A failed refetch never blanks a populated screen.
2. Data comes through the shared hooks from the real endpoints. No component imports a fixture.
3. No dead controls: nothing clickable does nothing; what is not built is not rendered.
4. Laid out for 1440 x 900 and 1280 x 720. The primary action is visible without scrolling at 1280 x 720.
5. Stage legibility: nothing discussed on stage is under 16 px; key numbers are at least 28 px.
6. Zero console errors and warnings on the path.
7. Every amount goes through `Money`; every estimate carries its label; every model-written sentence carries the "AI" mark; every person is drawn by `Avatar` as a monogram.
8. Crop test (decision B4): no rectangle that could be cropped from the screen contains both a real handle and a euro amount. Index items show their status line, no price, no offer control.
9. Colour and motion follow `07-design.md`: reserved colours only for their meanings, the shared easing and durations, reduced motion respected.
10. Enter submits the primary form; focus is visible; dialogs trap and restore focus. Copy is final and lives in the feature's copy file.
11. `pnpm verify` is green and the screen's lines in `prompts/qa-checklist.md` pass on `staging`.

The screen-specific part of done is in `02-product.md`. Captions during the wait are rendered by `MatchField` and defined only in `08-match-field.md` section 2.2; the slow case ("Still ranking." after 10 s) is checked on `/lab/matchfield`, not on a feature screen.

## 10. Tripwires

| Time | If | Then (already agreed, no discussion) |
|---|---|---|
| 12:00 | A builder's first screen does not render endpoint data | That builder pairs with the lead for 15 minutes, at once |
| 14:00 | Inbox list and detail are not on `staging` | Inbox scope becomes list, detail, accept, decline; counter is built after those work. Nobody is reassigned. The counter is then decided at the 21:00 go/no-go (section 11) |
| 14:00 | Brief to shortlist with model calls is not on `staging` | Promotion 1 happens anyway with the plain-code matcher and level 0 |
| 17:00 | The inbox is not at definition of done | `features/deal/` moves to BRAND. BRAND's lowest-priority item is cut (the first item of section 11 still in BRAND's plan). The lead adds `web/src/features/deal/` to BRAND's allowed paths in `check:paths` and announces it. It does not move to the lead |
| 22:00 | Visual go / no-go | The highest canvas level that has run 20 consecutive matches on the demo laptop with an external display, inside the budget of `08-match-field.md`, with no missed completion, is committed as `STAGE_LEVEL` and the stage mode is `canvas`. If none qualifies, the stage mode is `dom` (level 0). Work on higher levels stops at 22:00 either way |

## 11. Cut list, in order, and what is never cut

This section is the only cut list and never-cut list; `02-product.md` points here. Cut from the top. A cut item is removed from the screen, not left as a dead control. Already out before the start, never built: chip editing of the parsed brief (chips are read-only; to change the result the brand edits the text and submits again), a brand counter, extra deliverable types, split view, phone width.

| # | Cut | What remains |
|---|---|---|
| 1 | Index lane (`data/index.json`). When on, it is a separate tab of the shortlist ("Also fits, from the open index") and no euro amount is rendered while that tab is open | The example roster alone; no tab is rendered (decision B5) |
| 2 | Creator drawer | The shortlist card carries the reason and the price |
| 3 | Agency inbox view | Label and independents views |
| 4 | In-budget marks and picks | The budget line on the tracker and summary |
| 5 | Visual level 3, then level 2 | Level 1, or level 0 |
| 6 | Write-through persistence (`DATA_DIR`) | Memory only; the seed returns on every boot; reset still works |
| 7 | "Print" button and its stylesheet (a SHOULD, built last) | The booking summary on screen; the button is not rendered |

Never cut: a freestyle brief to a shortlist; send offer; live arrival in the inbox within about 2 s; accept; the booking summary numbers. The crop test, the "AI" mark and "never a 5xx on the brief endpoints" are rules, not features, and are never traded for time.

The manager's counter is not in the never-cut list. It stays on the stage path unless the lead drops it at the 21:00 go/no-go. If it is dropped, the stage path accepts TAVO at 3 500, the summary reads 5 000 / 500 / 5 500 / 90, and PITCH updates the script; the unit tests keep decision B12.

## 12. Stage ladder

This section is the only definition of the stage ladder; `03-architecture.md`, `10-demo-script.md` and `14-risks.md` point here. Laptop A = laptop 1 (the brand). Laptop B = laptop 2 (the manager inbox). Rehearsed in this order on Sunday at 07:00. Step down one rung on the first failure; do not debug on stage.

| Plan | Setup | Needs |
|---|---|---|
| A | The hosted `demo` URL; both laptops on a team phone hotspot, never the venue wifi | Hotspot, Railway |
| B | `pnpm demo:local` on laptop 1 (one local process on port 8787); laptop 2 joins the same hotspot and opens laptop 1's LAN address. Model calls go out over the hotspot | Hotspot for the LAN and the model |
| C | Plan B with the model switched off on `/ops`: rehearsed briefs come from the cache, any other brief from the plain-code matcher | The hotspot only as a LAN; no internet |
| D | The backup video recorded Sunday 07:00 | A laptop |
