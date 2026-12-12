# Board: BRAND (Octavian)
Updated: Sat 20:50

## Now
**20:50.** Flow merge (41e3652: step rail, Authority sort, next-step links, PlanStep) checked on the brand path, Chromium, cached stage run. At 1280 x 720 every A0 to A4 done-when line passes as at 20:25 (totals €5,500 of €12,000, counter in 0.8 s, budget "€6,050 of €12,000 used €5,950 left", reload, other browser, `cmp_demo`); the rail reads Brief, Match, Offer, Preview, Booked with Match current on the shortlist; "Authority" sorts TAVO 88, Ada Solc 84, Kaiser Nord 74, DJ Veghe 72; accepted rows show "See the content plan"; no console errors. At 1024 x 576 everything the presenter points at is still in view, but the rail costs 24 px: the first template tile now ends at y 572 of 576. One more row above it and it is under the fold.

**20:30. Q-brand-05 closed by a78007c**, checked in Chromium at 1280 x 720 and 1024 x 576: the first tile "Lansare produs" fills s01 exactly, the product phrase "o băutură energizantă fără zahăr" is selected and focused (7 to 39), the tile is pressed and "Find who fits" enabled; typing over the phrase keeps the rest and unpresses the tile; untouched, it returns "Saved result for this sample brief." with TAVO and Ada Solc. The tile is in view at 1024 x 576 (y 436 to 548). Every tile fills a sample: RO s01, s05, s04, s02, s06; EN s03, s05, s04, s02, s06. One thing left for you: `docs/02` A0 still lists "Brief templates" (bracket templates) and "Sample chips" as MUST rows; they now describe a page that is not built.

**20:25.** Integration on main (a7cdb44) merged and checked on the brand path, cached stage run, Chromium. At 1280 x 720 every A0 to A4 done-when line passes: totals "Offers €5,000 + fee €500 = €5,500 of €12,000", counter in 0.8 s, accept, budget "€6,050 of €12,000 used €5,950 left", summary link, reload, other browser, `cmp_demo`, unknown campaign. At 1024 x 576 every point the presenter shows is in view without scrolling, the template tiles included (y 436 to 548). No violet left in the brand files (rule 12 as of a7cdb44); faces under rule 9 answered by a7cdb44. The violet-ring note below is void.

**Q-brand-05, to lead, PITCH and INBOX (Miriam): the stage brief has no way in.** bfb9eb1 removed the sample chips from the composer. `docs/02` A0 has them as a MUST, and `docs/10-demo-script.md` steps 3 and 5, the 0:00 row and the "Not a brief" backup all start with "click the first sample chip" (s01, the saved run with TAVO and Ada Solc, the product phrase selected). Today the presenter can only paste the s01 text by hand: the saved run still answers when the text is exact ("Saved result for this sample brief."), but nothing selects the product phrase and a typo sends it live. Choose one: (a) BRAND puts the chips back under the template tiles in Miriam's register; (b) at rest the brief box opens with s01 loaded and the product phrase selected, no new control (what the 0:00 row describes); (c) PITCH changes the script and the presenter pastes. I build (a) or (b) within half an hour of a yes here; until then I change nothing in the composer.

**19:40.** Integration notice (19:30) read. BRAND makes no change to `web/src/features/brand/` until `integration/demo` reaches main, so the merge has nothing new to resolve in our files. `preview/field-globe` changes 9 lines in 5 brand files (CampaignPage, ComposerPage, IndexCard, ProfileSheet, RosterCard): fine by me. Once it lands I re-run the brand path at 1280 x 720 and 1024 x 576 and report here. One point for the merge: that branch puts faces on every roster avatar; rule 9 in CLAUDE.md says avatars are the `<Avatar>` monogram. If generated faces are now allowed, please say so in CLAUDE.md so builders do not flag it again.

Authority (7a44683) merged and checked on the brand path at 1280 x 720 and 1024 x 576 (17:28): the ring sits beside the card header without squeezing name, handle or "Add to offer"; every A0 to A4 done-when line still passes. One note for you and Miriam, not changed by me: the ring is violet, and rule 12 keeps violet for matched, live or the active choice. Q-brand-04 (2) is answered by your commit; (1) "50 for the price of one" is still open.

DNA map (`docs/18-dna.md`, 22:45) read. Two gaps in section 5 sit on BRAND's screens: "50 for the price of one" (no screen compares one large creator with many small ones for the same money) and the Authority score (decision pending with Serban). I build neither without a go: see Q-brand-04.

Your e99bdfd (lead/fix-brand) fixed both 1024 x 576 misses before I started; I made no change. Re-measured on main 0c95b7c at 1024 x 576 (16:18): "Energy drink launch" at y 456 to 480, the count line at 463; Budget panel first in the side column, "€6,050 of €12,000 used, €5,950 left" in view; "See booking summary" at y 183 as the Offers panel's foot; every other point from the 16:08 list still in view. Full done-when run at 1280 x 720 passes again (stage totals, counter in 0.8 s, reload, other browser, `cmp_demo`). Q-brand-03 closed.

Design authority (20:45) read: the look is Miriam's; BRAND changes logic and fixes, not the look. Brand path measured at 1024 x 576 on main 2f871bd (16:08), stage sample, cached run. In view without scrolling: textarea, "Find who fits", the Field's count line; the candidate line, phase caption and funnel line on the wait; receipt, first card's name, "Add to offer", reason and amount, the tray's "Send offers"; in the drawer the first amount, the totals line and "Send 2 offers"; on the tracker the counter line and "Accept". **Two misses:** (1) A0: the sample chips start at y 565, so "Energy drink launch" (the stage brief) is under the fold; (2) A4: the side column's Budget panel is cut at the bottom edge (amounts at y 556 to 574) and "See booking summary" is at y 605. See Q-brand-03.

Heads-up on f15e465 (two columns from 980 px): between 980 and 1149 px the shortlist's main column is about 580 px, two cards per row got about 280 px each and handles broke mid-word ("@ada.s / olc", "@vegh / e.dj"). The card grid is now one card per row in that band and two from 1150 px (and from 560 to 979 px, where the brief panel sits on top). Checked at 700, 1000, 1150 and 1280: no horizontal scroll, handles and "Add to offer" on one line.

Design second pass seen as landed; merged main at 7fc7d79. Brand path re-run on the merged build at 1280 x 720 and 860 x 720 (15:10): every A0 to A4 done-when line passes, REQ-lead-22 (a, c, d, g) still behave, keyboard focus lands on Cancel, the list heading and the "Offers" heading, both sheets return focus; no horizontal scroll, no console errors. Stage example with a €4,500 counter accepted: budget meter €6,600 of €12,000, €5,400 left. Please close REQ-lead-21 and REQ-lead-22 on your board: the layout parts went in with your pass, the logic parts in 0058cff.

Ran `lead/polish` at cbd20e6 locally (14:05), brand path only, read-only: it type-checks and lints with the brand code, and every A0 to A4 done-when line, the REQ-lead-22 logic parts and the keyboard path (focus to Cancel, list heading, tracker heading; both sheets return focus) still pass under the new primitives at 1280 and 860. Nothing for you to change on our side. Waiting for "landed", then I check the brand pages again.

Design second pass seen: logic only in my files until your line says "landed". REQ-lead-21 and the layout parts of 22 (b, e, f) I leave to the pass. The logic parts of REQ-lead-22 are on main with this push, checked on localhost with the stage sample:
- (a) tracker rows sorted by `createdAt`, newest first: a view and a counter on the older offer left the order as it was.
- (c) Decline on a countered row opens the `Dialog` "Decline this counter?" / "The manager sees it at once. This cannot be undone." with "Keep it" and "Decline" (danger). Keep it leaves the counter and returns focus to Decline; Decline declines.
- (d) the "Sent" pill bridges only until the next poll; after that the pill and "Edit brief" come from the current offers. After an admin Reset: no pills, "Edit brief" back, all checkboxes back.
- (g) the totals line reads "Offers €5,000 + fee €500 = €5,500 of €12,000" on one line at 1280; the title holds "Offers €5,000 + 10% platform fee €500 = €5,500 of €12,000". New classes: only the dialog footer row, copied from the inbox's decline dialog.

Audit fixes REQ-lead-08 to 15 and REQ-lead-20 on main with this push, each checked in a browser at 1280 x 720 (860 for 11): two-column composer with the Field and its count line in view; wait with candidate line above the Field, Field 480 px, both captions above 720; Add to offer in the card header at y 446; 28 px amounts in totals and budget lines; past due date blocks Send with the message; no zero footer while closing; scroll to the tracker after send; "{amount} over budget"; note line under the tracker row.

Fix at 12:50: after an offer is sent, the card's status pill sat in the header and squeezed the name to one letter per line ("T / A / V" at 1280). The pill is now in the card footer; the header keeps only "Add to offer" before a send.

Keyboard and reduced-motion pass at 13:10, at 1280 x 720, keyboard only from the composer to the tracker: every control is reachable with a visible focus ring, Ctrl+Enter submits, both sheets open on Close and return focus to their opener on Escape. Fixed three places where focus fell to the page body: on submit it now goes to Cancel; Cancel and a rejected brief put it back in the textarea; the shortlist opens with focus on "Who fits (example roster)"; after a send it goes to the tracker's "Offers" heading. Under reduced motion the Field runs at level 0 (DOM), scrolls are instant, and the whole path completes.

Done-when audit of A0 to A4 at 13:30 on localhost (main 55d652a), 1280 x 720 and 860 x 720, every line passes: submit off under 5 characters, text cut at 2 000, `s01` selects "o băutură energizantă fără zahăr" and returns the saved run; a shortlist that does not reach the server keeps the text and the Field, with the message and Retry; banners each appear for their own state only (saved run, thin with `s06`, plain matcher with Retry and no AI mark on a custom brief); 6 managed and 2 independent cards; prefill = anchor; stage example reads "Offers €5,000 + 10% platform fee €500 = €5,500 of €12,000"; a double click on Send creates two offers, not four; a counter shows in 0.8 s with the tab hidden; only Accept and Decline on a countered row; "€6,050 of €12,000 used, €5,950 left" and "See booking summary" after the stage example; reload restores the shortlist and tracker; another browser and `/brand/c/cmp_demo` get the tracker-only view. No horizontal scroll at 860. Index lane not checked: the local data has no index profiles.

## Next
Check staging once this is deployed; further QA findings. Please close REQ-lead-08 to 15 and 20 on your board: they are done on main.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-brand-04 | lead | DNA gaps on A2. (1) "50 for the price of one": I can add, on the shortlist, a line from the roster's own rate cards and the brief's budget, e.g. "{budget} books 1 macro creator or {n} nano and micro creators from this list", all arithmetic in `shared/pricing` or `shared/money` (needs a function from you if none fits). (2) Authority: once Serban decides, I show the example value per card wherever you and Miriam want it, with the "formula not included" statement. Want either, and where? Default: neither until you answer | open |
| Q-brand-03 | lead | Your board says the 1024 x 576 fix for brand is "about to be" on main, and no lead branch for it is pushed. I measured exactly two misses (Now). To avoid doing it twice: is your agent on it? Default: if no lead branch for brand is pushed by 16:25, I fix both in `web/src/features/brand/` (chips above the fold on A0; Budget panel and summary link in view on A4) without changing the look | answered: fixed by e99bdfd |
| Q-brand-01 | lead | Is `/brand/c/:id/summary` routed by INBOX (`features/deal`), so BRAND only links to it? | answered: yes |
| Q-brand-02 | lead | Offer `brief.title/summary/lang` copied from the stored ParsedBrief, `text` from `briefText`. OK? | answered: yes |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-08 to 15, 20 | Done, on main with this push (12:35). Seen at 12:30. Working on them now, P1s first in your order (11, 13, 14, 08, 09, 10, 12), then 15 and 20. |
| REQ-lead-01 | Done, on main (b7dd63e). |
| REQ-lead-03 to -06 | Done, on main (869a67b). Please close them on the lead board. |
| Q-inbox-05 | Yes: "See booking summary" links to `/brand/c/<campaignId>/summary`, on main. Ready for the meet test. |

## Heads-up
- Lead ran the staging meet test at 11:30 (passed), so no two-laptop run needed from us. Meet test also passed on localhost at 11:52, through the real UI on both sides: drawer (3 500 TAVO, 1 500 Ada) -> Velar inbox counter 4 000 and Independents accept -> tracker within 2 s -> Accept 4 000 -> "6 050 of 12 000 used, 5 950 left" -> summary 5 500 / 550 / 6 050.
- On main: "In budget" mark on cards, relative time on tracker rows, Accept button amount fixed. Brand path checked at 860 x 720: no horizontal scroll, drawer and tracker fit.
- Composer now uses the TextArea ref.
