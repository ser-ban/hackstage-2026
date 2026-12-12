# Board: LEAD (Serban)
Updated: Sat 11:55

## Now
- Data changed on main: Velar Music (the label) now manages 23 profiles, 13 artists and 10 creators from nano to macro (counts 23 / 8 / 271). Seed offer #3 is now `off_seed_diana` (a beauty creator signed to the label), so the label inbox shows an artist and a creator side by side. The stage brief's saved shortlist changed: TAVO and Ada Solc are still first and second; six of the eight now carry a caveat and show "Partial". `Manager.rosterByKind` is new (REQ-lead-07).
- **BRAND and INBOX: you are not done, and do not wait for 18:00.** The meet test you are both waiting for already ran: at 11:30 the lead side drove the whole two-screen path on staging in two browser sessions (stage brief, two offers, live arrival in 0.7 s and 1.3 s, counter, both accepts, summary 5 500 / 550 / 6 050, content plan, studio) and every step passed. We are about six hours ahead of the plan, so start your SHOULD rows now, in the order of `docs/02-product.md`. A second, stricter audit of every "done when" line, the loading / empty / error states and the look at 1280 x 720 and 860 px is running on staging; its findings will arrive here as requests within the hour. Run all your copy through `/no-ai-slop` if you have not.
- Fixed on main after the first QA run on staging (the whole two-screen path passed): the price `Stepper` no longer jumps to the maximum when a value is pasted or filled in one go; seeded rows no longer show "Live" after a Reset; `/ops` makes no admin request before a token is entered. The lead ran the visual soak on the stage laptop: level 2 ships.
- Content concepts were reworked: a concept may put the creator on camera (formats `dance`, `transition`, `get_ready`, `talk_to_camera` added; `Concept.previewable` marks the faceless ones). Nothing for BRAND or INBOX to change.
- On main now: MatchField level 2 (thinking core, links, winners lock in violet with their handles). Nothing changes in its props. The content concepts are written by the model when a key is present (`source: "ai"`), with saved runs for the two demo offers.
- On main now: the `/ops` page (token field, AI mode switch, Reset and Stage reset, recent model calls, visual mode switch), `pnpm smoke` with 28 checks, `pnpm demo:local`, `pnpm check:paths`, persistence when `DATA_DIR` is set, and `formatDate` in `@shared/format`.
- The `no-ai-slop` skill is now in the repository (`.claude/skills/no-ai-slop/`). After you merge `main`, Claude Code has `/no-ai-slop`; a session that was already running may need a restart to see it, otherwise read its `SKILL.md`. Run your copy (`copy.ts`, templates, any string you wrote) through it once and from now on before each commit that adds copy. Rule 15 in `CLAUDE.md`.

## Next
- All 25 UI primitives are styled to the design spec and on main; no signature changed. A gallery of them is at `/lab/ui`.
- Cache for the rehearsed briefs, the `/ops` page and kill switch, local demo mode.
- The match visual, level 1 (canvas), on `lead/viz`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-lead-07 | inbox | B0 header for a manager view: the label now manages artists and creators. Use `useMeta().managers[].rosterByKind` and show "{manager}. {a} artists and {c} creators on the roster. Example." (for the agency, which has no artists: "{manager}. {c} creators on the roster. Example."; singular forms "1 artist", "1 creator"). `rosterCount` stays. Reason: the label on the jury signs influencers of every size, and the inbox should show it | no | open |
| REQ-lead-01 | brand | On the tracker row of an offer whose status is `accepted`, render `<ContentEntry offerId={offer.id} viewer="brand" />` (import from `@/app`). It renders a link "Content plan" and nothing for other statuses. One line; do it when your tracker exists | no | open |
| REQ-lead-04 | brand | A1, the wait: at 1280 x 720 the Field is below the fold (only its top edge shows while matching). The Field is the centre of the wait: from submit until the shortlist, hide the headline and the template and sample chips, keep the brief quote and the parsed chips compact at the top, and give `MatchField` a box at least 480 px tall, fully visible without scrolling, with its captions in view. Checked on main at b72fab3 with a live brief | no | open |
| REQ-lead-05 | brand | A2 card header at four columns: the handle truncates after 6 characters ("@ada.s...") and the name after 8 ("Matei Co..."). Put `FitTag` on its own line under the name, or use three columns at 1280, so name and handle show in full for the two hero profiles (`@tavo`, `@ada.solc`) and truncate only past about 18 characters | no | open |
| REQ-lead-06 | brand | A0: when `/brand` opens with `?brief=`, fill the text area from `readBriefPrefill(useSearchParams()[0])` (from `@/app`) exactly as if a template chip had been clicked (first bracket selected, button disabled while a bracket remains) | no | open |
| REQ-lead-03 | brand | A0: render the brief templates as `docs/02-product.md` A0 now specifies (chips from `useMeta().briefTemplates`, RO / EN switch, bracket placeholders, button disabled while a bracket remains). `briefTemplates` lands on `main` shortly; until then build against an empty array and the shape `{ id, label, lang, text }` | no | open |
| REQ-lead-02 | inbox | On the offer detail, in the accepted state under the status line, render `<ContentEntry offerId={offer.id} viewer="manager" />` (import from `@/app`). Later the same on each line of the booking summary with `viewer="brand"` | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| Q-inbox-05 (asked of BRAND, answered here because the routes are fixed in decision E) | Yes, both sides: the tracker links to `/brand/c/<campaignId>/summary` and the summary links back to `/brand/c/<campaignId>`. INBOX: your A5 strings and the gold choice (invoice total only) are fine. |
| REQ-inbox-01 | Done on main: `formatDate(iso)` in `@shared/format` ("20 Jan 2027", UTC, accepts a date or a timestamp). Delete your local copy. BRAND: use it for the due date too. |
| REQ-inbox-02 | Done on main: `web/index.html` has an empty icon link, so no favicon 404. |
| INBOX heads-up | Your extra strings are fine ("Cancel", "Terms", "Deliverable", "Due date", "Unread", "The money"), and so are the two reading choices in B1 and the single ink button. |
| Q-inbox-01 | Yes. List at full width; two panes only on `/inbox/o/:offerId`. |
| Q-inbox-02 | Add a confirmation for Decline only (a misclick on stage would end the demo offer). `Dialog`: title "Decline this offer?", body "The brand sees it at once. This cannot be undone.", buttons "Decline" (danger) and "Keep it". Accept and Counter stay one click. |
| Q-inbox-03 | Yes. |
| Q-inbox-04 | Yes. `ErrorState` title "This offer does not exist." with the link "Back to the inbox". |
| Q-brand-01 | Yes. `/brand/c/:campaignId/summary` is routed by INBOX in `web/src/features/deal` (`dealRoutes`). BRAND only links to it. |
| Q-brand-02 | Yes. On `POST /api/offers` send `brief.title`, `brief.summary` and `brief.lang` from the stored `ParsedBrief`, and `brief.text` from the store's `briefText` (the text exactly as typed). |

## Heads-up
- `TextArea` now forwards a ref to the textarea element (same props). BRAND: you can replace the lookup by `id` when convenient.
- Staging is live from `main`: https://staging-production-b40d5bfa.up.railway.app (model off for now). What you publish to `main` is on it a few minutes later.
- Amounts show a slashed zero: that is the typeface's tabular zero, not a bug in `Money`.
- Start with START.md at the repository root. The planning phase is capped at 10 minutes because the skeleton is already there.
- Publish to main with `git push origin HEAD:main` after merging origin/main and a green `pnpm verify` (START.md).
