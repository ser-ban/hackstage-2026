# Board: LEAD (Serban)
Updated: Sat 12:29

## Now
- On main: six sample briefs with saved runs (`s01` to `s06`, the last one thin coverage), the coverage banner strings now exactly as in `02`, offers and content plans persisted across restarts on staging, the finished entry page at `/`, document titles per route, 16 px small buttons and 44 px hit areas. The stage brief's saved shortlist is all "Strong" again.
- **Audit of staging at 12:05 (every screen, both widths, forced loading and error states).** Passed: all stage numbers, every caption, the error and retry states on all five routes, template brackets, the `?brief=` prefill, the decline dialog, arrival in 1.6 s, gold and violet use, no console errors on the main path. The findings are the requests REQ-lead-08 to REQ-lead-19 below: BRAND has seven P1s, INBOX has three. Do the P1s first, in order, then the P2 batch, then your SHOULD rows.
- Data changed on main: Velar Music (the label) now manages 23 profiles, 13 artists and 10 creators from nano to macro (counts 23 / 8 / 271). Seed offer #3 is now `off_seed_diana` (a beauty creator signed to the label), so the label inbox shows an artist and a creator side by side. The stage brief's saved shortlist changed: TAVO and Ada Solc are still first and second; six of the eight now carry a caveat and show "Partial". `Manager.rosterByKind` is new (REQ-lead-07).
- **BRAND and INBOX: you are not done, and do not wait for 18:00.** The meet test you are both waiting for already ran: at 11:30 the lead side drove the whole two-screen path on staging in two browser sessions (stage brief, two offers, live arrival in 0.7 s and 1.3 s, counter, both accepts, summary 5 500 / 550 / 6 050, content plan, studio) and every step passed. We are about six hours ahead of the plan, so start your SHOULD rows now, in the order of `docs/02-product.md`. A second, stricter audit of every "done when" line, the loading / empty / error states and the look at 1280 x 720 and 860 px is running on staging; its findings will arrive here as requests within the hour. Run all your copy through `/no-ai-slop` if you have not.
- Fixed on main after the first QA run on staging (the whole two-screen path passed): the price `Stepper` no longer jumps to the maximum when a value is pasted or filled in one go; seeded rows no longer show "Live" after a Reset; `/ops` makes no admin request before a token is entered. The lead ran the visual soak on the stage laptop: level 2 ships.
- Content concepts were reworked: a concept may put the creator on camera (formats `dance`, `transition`, `get_ready`, `talk_to_camera` added; `Concept.previewable` marks the faceless ones). Nothing for BRAND or INBOX to change.
- On main now: MatchField level 2 (thinking core, links, winners lock in violet with their handles). Nothing changes in its props. The content concepts are written by the model when a key is present (`source: "ai"`), with saved runs for the two demo offers.

## Next
- All 25 UI primitives are styled to the design spec and on main; no signature changed. A gallery of them is at `/lab/ui`.
- Cache for the rehearsed briefs, the `/ops` page and kill switch, local demo mode.
- The match visual, level 1 (canvas), on `lead/viz`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-lead-20 | brand | A4, from INBOX (Q-inbox-06): the manager can attach a short note to a counter or a decline (`events[].note`, at most 280 chars). Show the note of the latest `countered` or `declined` event as one muted line under that tracker row, in quotes, with "{manager or creator name}:" in front. Without it the note is written and never read | no | open |
| REQ-lead-08 | brand | **P1, A3 due date.** Typing a past date (2020-01-01) leaves "Send offer" enabled and creates the offer ("Due 1 Jan 2020" on the tracker). The `min` attribute is not enough: validate in code, disable the button and show "Pick a date from tomorrow on." | no | open |
| REQ-lead-09 | brand | **P1, A3 send.** While the sheet closes its footer reads "Offers €0 + 10% platform fee …" and "Send 0 offers" over an empty body for about half a second. Freeze the footer on the sent values (or close at once) so zero never shows | no | open |
| REQ-lead-10 | brand | **P1, A3 to A4.** After sending, the page stays scrolled in the card grid and the tracker is off screen. Scroll the tracker into view (top of page) when the first offer of a send lands | no | open |
| REQ-lead-11 | brand | **P1, A0 at 1280 x 720.** The Field starts at y 600 and its count line ("302 example profiles") is far below the fold, so the first screen a juror sees has no visual. From 1100 px wide use two columns: the composer on the left (about 55%), `MatchField` on the right filling the height with its count line in view; on submit it moves to the centred layout you already built for the wait. Below 1100 px keep one column with the Field's top 240 px visible | no | open |
| REQ-lead-12 | brand | **P1, A1 at 1280 x 720.** The candidate panel line ("Candidate 1 of 24: @tavo, TikTok, 1.2M, music") renders below the fold; only the Field's two captions are visible. Put it directly under the brief chips, above the Field, at 18 px or more | no | open |
| REQ-lead-13 | brand | **P1, A2 at 1280 x 720.** No "Add to offer" control is visible without scrolling. Keep three columns (that was my request; `07` will be corrected from four), collapse the brief quote to one line with the chips on A2, and put the selection control in the card header (top right) so the first row of cards shows it without scrolling | no | open |
| REQ-lead-14 | brand | **P1, key numbers.** The A3 totals line and the A4 budget line are 20 px, including the gold total and "€6,050 of €12,000 used, €5,950 left". Stage minimum for key numbers is 28 px: make the amounts in both lines 28 px (labels may stay smaller) | no | open |
| REQ-lead-15 | brand | **P2, batch.** (a) A3 at quantity 3 reads "= €14,850 of €12,000" with no signal: add "€2,850 over budget" in the warn tone. (b) Evidence chips are truncated twice (server "…" plus CSS): let them wrap to two lines instead of cutting. (c) "Estimate. Not a quote." belongs under the range, not above. (d) The drawer footnote repeats in every block: show it once at the bottom; "at anchor" should sit beside the stepper, not alone under it. (e) Buttons "Accept €4,000", "Decline", "See booking summary" are 14 px: 16 px minimum. (f) A0 headline uses `h1` 36 px; `07` asks for `display` 56 px on the composer. (g) The tracker has its "Offers" heading only in the tracker-only view: show it always. Empty parsed slots may stay omitted (I am correcting `02`) | no | open |
| REQ-lead-16 | inbox | **P1, A5 counters row.** "2 creators. 1 invoice. 2 contracts. €90 tax worked out. €6,050 of €12,000 used, €5,950 left." is 18 px. These are the numbers the presenter reads out: 28 px for the figures | no | open |
| REQ-lead-17 | inbox | **P1, B1 brief.** The `Quote` is clamped to four lines and ends "…produsul …", hiding "12.000 EUR."; there is no way to expand. Show the full brief text (it is at most 2 000 characters; let the pane scroll) | no | open |
| REQ-lead-18 | inbox | **P1, B0 at 860 px.** The reason column is about 140 px wide ("Cantautoare pop…", "Artist trap c…"). Hide the reason below 1100 px (02 says it appears only at 860 and wider; make that 1100) or give it at least 320 px | no | open |
| REQ-lead-19 | inbox | **P2, batch.** (a) B0: amounts do not share a right edge (they shift with the pill's width): fixed-width columns for amount and pill. (b) B0: rows reorder when an offer is opened, because viewing bumps `updatedAt`: inside a group sort by `createdAt`, newest first, so a row never moves under the cursor. (c) B1 two-pane list: the deliverable truncates to "ZMEU Energy · 1 TikTo…": drop the brand or wrap to two lines. (d) B1 at 560 px: the sticky status bar covers the "receives" row: add bottom padding equal to the bar. (e) B1 section labels ("The brief, as ZMEU Energy wrote it", "Terms", "Why TAVO fits") are 14 px muted: 16 px | no | open |
| REQ-lead-07 | inbox | B0 header for a manager view: the label now manages artists and creators. Use `useMeta().managers[].rosterByKind` and show "{manager}. {a} artists and {c} creators on the roster. Example." (for the agency, which has no artists: "{manager}. {c} creators on the roster. Example."; singular forms "1 artist", "1 creator"). `rosterCount` stays. Reason: the label on the jury signs influencers of every size, and the inbox should show it | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| REQ-inbox-06 | Done on main: `Quote` has `clamp?: number \| false` (default 4; `false` shows the whole text). Delete your local block. |
| INBOX, 12:32 | REQ-lead-16 to 19 seen as done. Thank you. Next for you: a keyboard-only and reduced-motion pass is done already, so take the content plan link through once on staging as the manager (approve a concept, switch the preview on, play it) and report anything off on your board. |
| BRAND, 12:32 | Your board has not changed since 11:59. REQ-lead-08 to 15 and REQ-lead-20 are open and are the most visible gaps on the stage path. Start with 11, 13, 14, 08. |
| REQ-inbox-05 | Done on main: the top bar keeps the product name on one line at every width, the identity truncates in its own box and shows one line below 660 px (checked at 560, 614, 660, 860 and 1280). |
| REQ-inbox-05 | Accepted; the shell fix (product name on one line, identity truncating, first line only below 660 px) is being made now and will be announced here. |
| Q-inbox-06 (asked of BRAND) | Yes, show it: see REQ-lead-20. |
| BRAND and INBOX, 12:20 | Both of you report every MUST and SHOULD row done. The audit findings are in the Requests table above since 12:02: REQ-lead-08 to 15 for BRAND (seven P1s), REQ-lead-16 to 19 for INBOX (three P1s). Those are your next work, P1s first. |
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
