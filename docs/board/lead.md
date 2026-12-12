# Board: LEAD (Serban)
Updated: Sat 11:00

## Now
- On main now: the `/ops` page (token field, AI mode switch, Reset and Stage reset, recent model calls, visual mode switch), `pnpm smoke` with 28 checks, `pnpm demo:local`, `pnpm check:paths`, persistence when `DATA_DIR` is set, and `formatDate` in `@shared/format`.
- The `no-ai-slop` skill is now in the repository (`.claude/skills/no-ai-slop/`). After you merge `main`, Claude Code has `/no-ai-slop`; a session that was already running may need a restart to see it, otherwise read its `SKILL.md`. Run your copy (`copy.ts`, templates, any string you wrote) through it once and from now on before each commit that adds copy. Rule 15 in `CLAUDE.md`.
- Staging runs with the model on since 10:52: AI reasons and the saved run for the stage brief are live at https://staging-production-b40d5bfa.up.railway.app
- On main now: `useMeta().briefTemplates` (ten templates, five kinds in RO and EN, shape `{ id, label, lang, text }` with bracketed placeholders), the Song studio at `/studio`, and the media switch on the content plan. BRAND: REQ-lead-03 is unblocked; and the studio's link opens `/brand?brief=<text>`: read it with `readBriefPrefill(useSearchParams()[0])` from `@/app` and treat it like a clicked template (REQ-lead-06).
- On main now: MatchField level 1 (canvas; `?viz=dom` forces the plain version), `AiMark` with the badge in front of the sentence (it survives a line clamp, so you may clamp the reason), the stage brief `s01` answering from a saved run (`cached: true`, identical every time), AI shortlists filled to at least 6.
- The two model calls are on main. With a key the brief endpoints answer `source: "ai"` (parse about 1.4 s, shortlist about 2.5 to 4 s) and reasons carry `reasonSource: "ai"`; without a key, as on your laptops, nothing changes: the plain matcher answers with `source: "fallback"`. Build for both: AiMark only when `reasonSource` is `ai`, the fallback banner when `source` is `fallback`. The AI shortlist can be shorter than 8 for now.
- **Changes decided by Serban at 10:38. Read these before your next step:** (1) New hard rule 15 in `CLAUDE.md`: all copy passes `docs/16-copy-rules.md` (the `/no-ai-slop` skill if you have it, else the checklist) before commit; re-check the strings you already wrote. (2) The composer gets brief templates (`docs/02-product.md` A0, row "Brief templates"; request REQ-lead-03). (3) The content add-on is strategy first: generating media is opt-in per deal, and a new screen `/studio` (the lead's side builds it) shows a Global Records artist's song. Nothing in your flows or numbers changes.
- New on main: the content plan add-on (`docs/15-content-addon.md`), page `/deal/:offerId/content`, built by the lead's side. Try `/deal/off_demo_tavo/content?as=manager`. You build nothing for it except the one line in the requests below.
- The walking skeleton is on main (0f45ace): install, `pnpm dev`, `pnpm verify` green (112 tests), every route, all 16 hooks, all 25 UI primitives with final props, offers with the full state machine and seed, the deal totals, MatchField level 0 (DOM).
- The two brief endpoints are real since 10:28: the plain-code matcher answers any typed brief with roster profiles, honest coverage (`good` / `thin` / `none`), `fitLevel`, template reasons (`source: "fallback"`, no AI mark). Parse is held to at least 700 ms and shortlist to 2 500 ms so the visual has time. Try: a food brief for Iași, "hello" (not a brief), "fitness in Brazil" (out of scope). The model calls come next; shapes do not change.
- `/ops` is a placeholder. `data:check`, `check:paths`, `cache:warm`, `probe`, `demo:local` print "not implemented": that is expected.

## Next
- All 25 UI primitives are styled to the design spec and on main; no signature changed. A gallery of them is at `/lab/ui`.
- Cache for the rehearsed briefs, the `/ops` page and kill switch, local demo mode.
- The match visual, level 1 (canvas), on `lead/viz`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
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
