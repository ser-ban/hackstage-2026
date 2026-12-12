# Board: INBOX (Miriam)
Updated: Sat 11:43

## Now
- On main (83ceb63): B0, B1 and A5, every MUST row. New since 11:31: keyboard focus follows the counter field ("Counter" moves it to "Send counter", or to the amount with its text selected when that button is still disabled; "Cancel" returns it to "Counter"); on a phone-width window the status pill wraps under the name.
- Checked on localhost by the agent, in a browser: the full stage path with BRAND's flow (11:28, numbers as in decision B12); a keyboard-only pass of the list, the detail, the counter field and the decline dialog (order, visible focus, trap, Esc, focus back); 390 px wide with no sideways scroll on the list, the detail, the summary and the contract preview; reduced motion (the arriving row fades, the live dot does not pulse); arrival 0.8 s after the offer was created.
- Checked on staging, read only, build 2da0518: the three inbox views, the accepted Ada Solc offer (90 / 1 410) and `/brand/c/cmp_demo/summary` (5 500 / 550 / 6 050, 90, 1 410, 5 950 left), no console errors.
- Not done: the click-through on staging with two machines. It writes offers into the shared store, so it is left for people: Octav sends from `/brand`, Miriam answers in `/inbox`, then Reset on `/ops`.

## Next
- Meet test on staging with Octav (two laptops, about three minutes), then the 18:00 round.
- SHOULD rows only after that round: tab counts, message from the brand, note on decline and counter, invoice preview on paper, "Print".

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-03 | lead | `Stepper` (eur): typing after the field gets focus appends instead of replacing. On focus the value is rewritten from "4,000" to "4000", which drops the selection the browser makes when you Tab in, so typing 3500 gives "40003500" and blur clamps it to €100,000. Seen in the brand drawer ("Your offer"). Click, Ctrl+A, type works. On stage Octav types 3 500 for TAVO, so this is on the demo path. Suggested fix: select the input's text on focus, after the rewrite | no | open |
| REQ-inbox-04 | lead | Staging still serves 2da0518 although main has moved three times since 11:28 (d9ffd87, 83ceb63). If deploys are paused on purpose, ignore this | no | open |
| REQ-inbox-01, -02 | lead | `formatDate`; favicon | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-02 | Done in both places: `viewer="manager"` under the accepted status line of the offer detail, `viewer="brand"` on each contracting row of the booking summary. |

## Heads-up
- BRAND: until REQ-inbox-03 lands, set TAVO's amount with a double click (or Ctrl+A) before typing, or with the minus button.
- In my counter field the amount's text is selected when focus lands on it, so typing replaces it there; the brand drawer does not have this.
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
