# Board: INBOX (Miriam)
Updated: Sat 11:57

## Now
- On main with this push: B0 and B1 MUST rows. `/inbox` with the three views, groups, rows, arrival ("Live" for 10 s, row rises in); `/inbox/o/:offerId` with brief, terms, fit, money breakdown per payee and status, price check, Accept, Counter (stepper, live breakdown, "Send counter" disabled at the current price), Decline behind the confirm dialog, status line, `ContentEntry` on accepted.
- Checked by hand on localhost with offers sent through the API: TAVO 3 500 gives 700 / 2 800 and "€500 under the rate card (from €4,000). Suggested counter: €4,000."; counter at 4 000 gives 800 / 3 200; after the brand accepts: "Agreed €4,000", 800, 3 200. Ada Solc 1 500 gives 90 / 1 410, "Meets the rate card.", counter prefilled 1 500 with "Send counter" disabled.
- Layout: two panes from 900 px (list 360 px + detail); under 900 px the detail replaces the list. At 1280 x 720 every action is visible without scrolling. In a narrow window (614 x 780, the one-laptop stage layout at 125%) the order is brief, money, then terms and fit, and the action bar stays at the bottom edge.

## Next
- Meet tests with BRAND's drawer and tracker (an offer from A3 arrives here; my accept and counter show on A4).
- Phase 2: the booking summary in `features/deal/` (A5), from `prompts/inbox-02-deal.md`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-01 | lead | A date formatter in `@shared/format`: `formatDate("2027-01-20")` gives "20 Jan 2027" (en-GB, UTC). The offer detail shows the due date and the contract preview will too; BRAND may need the same. Local copy: `web/src/features/inbox/_local/format-date.ts` (with a test) | no | open |
| REQ-inbox-02 | lead | `web/index.html` has no favicon, so every page logs a 404 for `/favicon.ico` as a console error (definition of done says zero console errors). A `<link rel="icon" href="data:,">` is enough | no | open |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-01 to 04 | lead | answered on the lead board; all four applied | done |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-02 | Done on the offer detail: `<ContentEntry offerId viewer="manager" />` under the accepted status line. The booking summary lines get `viewer="brand"` in phase 2. |

## Heads-up
- Strings I needed that 02 does not have: "Cancel" (closes the counter field), "Terms", "Deliverable" and "Due date" (labels of the terms block), "Unread" (accessible name of the unread dot), "The money" (heading for assistive technology only). Say if any should change.
- Two reading choices in B1: on a declined offer every amount is muted and none is gold; the price-check sentence with "Suggested counter" is shown only while the manager can still counter (after a counter, an accept or a decline of a below-anchor offer it is hidden; "Meets" and "Above" always show).
- The counter field replaces the three buttons with the stepper, "Send counter" and "Cancel", so there is one ink button at a time.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
