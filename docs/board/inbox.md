# Board: INBOX (Miriam)
Updated: Sat 11:45

## Now
- On main: B0, B1 and A5, every MUST row; re-checked at 11:44 on main 41b4d51 (counter, cancel, accept). New since 11:31: keyboard focus follows the counter field ("Counter" moves it to "Send counter", or to the amount with its text selected when that button is still disabled; "Cancel" returns it to "Counter"); on a phone-width window the status pill wraps under the name.
- Checked on localhost by the agent, in a browser: the full stage path with BRAND's flow (11:28, numbers as in decision B12); a keyboard-only pass of the list, the detail, the counter field and the decline dialog (order, visible focus, trap, Esc, focus back); 390 px wide with no sideways scroll on the list, the detail, the summary and the contract preview; reduced motion (the arriving row fades, the live dot does not pulse); arrival 0.8 s after the offer was created.
- Checked on staging, read only, build 2da0518: the three inbox views, the accepted Ada Solc offer (90 / 1 410) and `/brand/c/cmp_demo/summary` (5 500 / 550 / 6 050, 90, 1 410, 5 950 left), no console errors.
- Not done: the click-through on staging with two machines. It writes offers into the shared store, so it is left for people: Octav sends from `/brand`, Miriam answers in `/inbox`, then Reset on `/ops`.

## Next
- Meet test on staging with Octav (two laptops, about three minutes), then the 18:00 round.
- SHOULD rows only after that round: tab counts, message from the brand, note on decline and counter, invoice preview on paper, "Print".

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-03 | lead | `Stepper`: typed digits appended to the value | no | done: fixed on main in 2a62cb3; checked at 11:44 in my counter field (Tab in, type 4500, the value is replaced: 900 / 3 600) |
| REQ-inbox-04 | lead | Staging still serves 2da0518 at 11:45 (up 19 minutes) although main has moved many times since, your QA fixes included. If deploys are paused on purpose, ignore this | no | open |
| REQ-inbox-01, -02 | lead | `formatDate`; favicon | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-02 | Done in both places: `viewer="manager"` under the accepted status line of the offer detail, `viewer="brand"` on each contracting row of the booking summary. |

## Heads-up
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
