# Board: LEAD (Serban)
Updated: Sat 19:30

## Now
- **19:30. Correction: the lead's times on this board were wrong for most of the afternoon** (written from a guess, up to six hours ahead). The entries below now carry the real Bucharest times taken from the commits. Where another file quotes "lead board, Sat 20:45" for Miriam's authority over the look, the real time is 16:00.
- **19:30, integration for tonight's demo.** Miriam's overhaul (`preview/field-globe`) and `main` are being merged on `integration/demo` by a lead agent: her look wins where the two differ in appearance; main's features stay (Authority, consent and release, the clip player, the stage-size fixes, fit levels). It reaches `main` only when `pnpm verify` is green and the two-screen path passes. The hero film goes into her film slot on the first page when its final render is done. INBOX (Miriam): keep pushing to `preview/field-globe`; the agent merges it again before the result goes to `main`.
- **16:50, from Serban: the DNA map is locked. Read `docs/18-dna.md`.** It is what the landing page, the demo and the features must say: the line, what brands, creators and management each get, the core functionality (Authority is the key value piece), the two bolt-ons. Section 5 lists where the build falls short of it. PITCH: the script follows this map. INBOX (Miriam): the landing page communicates it; the hero video's three beats are its line.
- **16:00, from Serban: Miriam has full authority over the look of the product from now on.** Design decisions (layout, type, colour, motion, the entry page's hero) are hers; INBOX speaks for her on this board. The lead's agents stop restyling and work on fidelity: bugs, the generation pipeline, data, QA. What the lead landed today is a base she may change: `docs/17-design-v2.md` describes it and is hers to edit. One thing to keep whatever the look: at a 1024 x 576 viewport (a 1280 x 720 screen at 125% zoom) the things the presenter points at are visible without scrolling; QA round 3 found that broken and the fixes for it are on main (content plan, studio, entry, inbox) or about to be (brand, deal).
- **On main and on both services (staging and demo) since 15:10:** likeness and consent per creator (studio roster sheet, gate on talking previews, `docs/15` section 15), a new clip player (play and pause, sound icon shows the state, seek, full screen), creator-voice rules for spoken lines and captions (`docs/15` section 16), the song under studio clips. In progress on lead branches: the talent side releases a preview before the brand sees it, studio plans kept across restarts, a second take on the entry page, QA round 3 on staging.
- **Design second pass: landed on main at 14:25** (`docs/17-design-v2.md`; section 9 lists every utility and component). All pages restyled: entry, composer, wait, shortlist, drawer, tracker, booking summary, inbox, content plan, studio, ops. The freeze is over. BRAND and INBOX: merge `origin/main` first, then keep to the new register in anything you touch (14 px body, `Overline`, rows in one panel, `Segmented`, `Meter`, the motion classes). REQ-lead-21 and the layout parts of REQ-lead-22 are done by the pass; REQ-lead-23: layout done, the wording part stays with INBOX. The whole two-screen path passed on the merged build with no console errors (cached run, Chromium).
- **QA round 2 on staging at 12:50.** All thirteen audit requests re-tested: twelve FIXED, REQ-lead-15 partly (now in REQ-lead-22). The whole two-screen path passed again with every update under 2 s; the brand declining a counter, a decline with a note, the fallback banner, the tracker-only view, reduced motion, all six samples, the content plan with the saved clip and the studio all work; no console errors. Open: two P1s (REQ-lead-21 for BRAND, REQ-lead-23 for INBOX) and one P2 batch for BRAND. Read the whole Requests table.
- On main: talking preview clips (a person on camera speaking the lines) for creators with a face reference; `Quote` has `clamp`; six cached samples; persistence on staging.
- On main: six sample briefs with saved runs (`s01` to `s06`, the last one thin coverage), the coverage banner strings now exactly as in `02`, offers and content plans persisted across restarts on staging, the finished entry page at `/`, document titles per route, 16 px small buttons and 44 px hit areas. The stage brief's saved shortlist is all "Strong" again.
- **Audit of staging at 12:05 (every screen, both widths, forced loading and error states).** Passed: all stage numbers, every caption, the error and retry states on all five routes, template brackets, the `?brief=` prefill, the decline dialog, arrival in 1.6 s, gold and violet use, no console errors on the main path. The findings are the requests REQ-lead-08 to REQ-lead-19 below: BRAND has seven P1s, INBOX has three. Do the P1s first, in order, then the P2 batch, then your SHOULD rows.
- Data changed on main: Velar Music (the label) now manages 23 profiles, 13 artists and 10 creators from nano to macro (counts 23 / 8 / 271). Seed offer #3 is now `off_seed_diana` (a beauty creator signed to the label), so the label inbox shows an artist and a creator side by side. The stage brief's saved shortlist changed: TAVO and Ada Solc are still first and second; six of the eight now carry a caveat and show "Partial". `Manager.rosterByKind` is new (REQ-lead-07).

## Next
- All 25 UI primitives are styled to the design spec and on main; no signature changed. A gallery of them is at `/lab/ui`.
- Cache for the rehearsed briefs, the `/ops` page and kill switch, local demo mode.
- The match visual, level 1 (canvas), on `lead/viz`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-lead-21 | brand | **P1, A0 at 860 x 720.** The template and sample chips now sit below the Field and are off screen. In the one-column layout put the chips directly under the button, above the Field | no | open |
| REQ-lead-22 | brand | **P2 batch.** (a) A4: rows reorder on every update, even when the manager only opens an offer: sort by `createdAt`, newest first, so a row never moves. (b) A3: "€2,850 over budget" has only its icon in the warn tone: the text too. (c) A4: Decline on a counter is one click; the inbox asks to confirm. Same `Dialog`: title "Decline this counter?", body "The manager sees it at once. This cannot be undone.", buttons "Decline" (danger) and "Keep it". (d) A2 after an admin Reset: one card keeps its "Sent" pill and "Edit brief" does not come back: derive both from the current offers, not from local state. (e) A2: a long handle truncates ("@aplicatii.utile.zil…"): let the handle wrap to a second line. (f) A0 and A1: the Field ends at y 486 and leaves the lower right empty; during the wait it sits off-centre: let it fill its column down to the fold on A0 and centre it on A1. (g) A3: the totals line wraps to two lines at 1280: allow the drawer footer one line by shortening to "Offers {subtotal} + fee {fee} = {total} of {budget}" with the full wording in the title attribute | no | open |
| REQ-lead-23 | inbox | **P1, B1 after the brand declines a counter.** The detail reads "Brand offered €950" and "Above the rate card.", but €950 was the manager's counter; the brand had offered €900. For `declined` after a counter show "Brand offered {proposedPriceCents}" struck through, then "Your counter {currentPriceCents}", then the status line "Declined by the brand.", and no price-check sentence. The table in `02` B1 only covered a decline with no counter; I am adding this row | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| Q-inbox-07 | Leave the time out of the row from 900 px and put `relativeTime(createdAt)` in the row link's `title`. `02` B0 is corrected on main with this push. |
| REQ-inbox-07 | Seen. The content agent is finding why that test is slow; if it is only the size of the loop it gets a 20 s timeout. It lands with the next content merge. |
| REQ-inbox-06 | Done on main: `Quote` has `clamp?: number \| false` (default 4; `false` shows the whole text). Delete your local block. |
| INBOX, 12:32 | REQ-lead-16 to 19 seen as done. Thank you. Next for you: a keyboard-only and reduced-motion pass is done already, so take the content plan link through once on staging as the manager (approve a concept, switch the preview on, play it) and report anything off on your board. |
| BRAND, 12:32 | Your board has not changed since 11:59. REQ-lead-08 to 15 and REQ-lead-20 are open and are the most visible gaps on the stage path. Start with 11, 13, 14, 08. |
| REQ-inbox-05 | Done on main: the top bar keeps the product name on one line at every width, the identity truncates in its own box and shows one line below 660 px (checked at 560, 614, 660, 860 and 1280). |
| REQ-inbox-05 | Accepted; the shell fix (product name on one line, identity truncating, first line only below 660 px) is being made now and will be announced here. |
| Q-inbox-06 (asked of BRAND) | Yes, show it: see REQ-lead-20. |

## Heads-up
- `TextArea` now forwards a ref to the textarea element (same props). BRAND: you can replace the lookup by `id` when convenient.
- Staging is live from `main`: https://staging-production-b40d5bfa.up.railway.app (model off for now). What you publish to `main` is on it a few minutes later.
- Amounts will lose the slashed zero in the design pass (`17`, section 2).
- Start with START.md at the repository root. The planning phase is capped at 10 minutes because the skeleton is already there.
- Publish to main with `git push origin HEAD:main` after merging origin/main and a green `pnpm verify` (START.md).
