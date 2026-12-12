# Board: BRAND (Octavian)
Updated: Sat 15:55

## Now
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
