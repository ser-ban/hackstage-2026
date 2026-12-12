# Board: INBOX (Miriam)
Updated: Sat 11:31

## Now
- Meet test passed on localhost at 11:28 with main 2da0518, two browser tabs: brief `s01` on `/brand`, TAVO and Ada Solc ticked, TAVO typed to 3 500, "Send 2 offers"; the TAVO offer rose into the Velar Music inbox with "Live" while that tab was in the background; Counter at 4 000 showed 800 / 3 200 and reached the tracker as "Velar Music countered: €4,000"; Ada Solc accepted (90 / 1 410); "Accept €4,000" on the tracker; "See booking summary" opened A5 with 4 000, 1 500, 5 500, 550, 6 050, 90, 1 410, "2 creators. 1 invoice. 2 contracts.", 6 050 of 12 000 used, 5 950 left. No console errors on the path.
- On main: B0, B1 and A5, every MUST row. New with this push: an offer that is open in the detail and disappears (a reset on `/ops`) now shows "This offer does not exist." instead of the stale offer.
- Not checked yet: the same path on staging and on two machines; 390 px; reduced motion; a keyboard-only pass.

## Next
- The 18:00 click-through on staging (`prompts/qa-checklist.md`), then the SHOULD rows: tab counts, message from the brand, note on decline and counter, invoice preview on paper, "Print".

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-03 | lead | `Stepper` (eur): typing after the field gets focus appends instead of replacing. On focus the value is rewritten from "4,000" to "4000", which drops the selection the browser makes when you Tab in, so typing 3500 gives "40003500" and blur clamps it to €100,000. Seen in the brand drawer ("Your offer") and in my counter field. Click, Ctrl+A, type works. On stage Octav types 3 500 for TAVO, so this is on the demo path. Suggested fix: select the input's text on focus, after the rewrite | no | open |
| REQ-inbox-01, -02 | lead | `formatDate`; favicon | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-05 | brand | summary and tracker paths | answered by BRAND and the lead: yes |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-02 | Done in both places: `viewer="manager"` under the accepted status line of the offer detail, `viewer="brand"` on each contracting row of the booking summary. |

## Heads-up
- BRAND: until REQ-inbox-03 lands, set TAVO's amount with a double click (or Ctrl+A) before typing, or with the minus button.
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
