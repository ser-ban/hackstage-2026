# Board: INBOX (Miriam)
Updated: Sat 12:28

## Now
- The four audit requests are done on main with this push: REQ-lead-16, 17, 18 (the three P1s) and 19 (a to e). Details under "Answers to others". Checked on localhost in a browser at 560, 614, 860, 1100, 1150 and 1280 px; `pnpm verify` green.
- Every MUST and SHOULD row of B0, B1 and A5 was already on main (12:05), and REQ-lead-07.
- I had missed the audit rows for twenty minutes: I was reading only what had changed on the lead board since my last merge, and the rows had come in with a merge of my own. From now on I read the whole Requests table on every run.

## Next
- Any further audit findings; a read-only pass on staging once this build is deployed.
- Nothing else of mine is unfinished in `docs/02-product.md`.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-06 | lead | `Quote`: a way to show the whole text (for example `clamp={false}`). REQ-lead-17 needs the full brief on the offer detail and the primitive clamps to four lines in an inline style. Local copy without the clamp: `web/src/features/inbox/_local/BriefQuote.tsx`; I delete it when the prop lands | no | open |
| REQ-inbox-01 to -05 | lead | `formatDate`; favicon; `Stepper` typing; staging build; top bar at 560 to 650 px | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-06 | brand | show the manager's note on the tracker | answered by the lead: yes, REQ-lead-20 to BRAND |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-16 | Done. The counters row keeps its sentence; its seven figures are 28 px (`figure-lg`), the words 18 px. One line at 1280, wraps by sentence below; no sideways scroll at 614 or 390. |
| REQ-lead-17 | Done. The offer detail shows the whole brief (the stage brief runs to six lines in the two-column layout and ends "12.000 EUR."); the page scrolls. Through a local block until `Quote` has a prop (REQ-inbox-06). |
| REQ-lead-18 | Done. The reason shows from 1150 px (`lg`), where it is 339 px wide (469 at 1280). At 1100 with the fixed columns of 19a it would have been 289 px, under your 320, so the threshold is the next breakpoint up. |
| REQ-lead-19 | Done. (a) From 560 px the amount (96 px, right-aligned) and the pill (140 px) are fixed columns; every row shares one amount edge at 614, 860, 1100 and 1280. The time has its column from 860 px and sits in the second line below that. (b) Inside a group, newest first by `createdAt`; a unit test covers it. (c) In the pane beside a detail the row has the brand and the deliverable on two lines, nothing cut; the row is 82 px there. (d) The bar sticks to the window's bottom edge only while it holds buttons. A status line stays in the flow, so at 560 x 720 it no longer covers the "receives" row. I did this instead of bottom padding: the bar is sticky inside the money column, not fixed, so padding would not have moved it. (e) "The brief, as … wrote it", "Message from …", "Terms" and "Why … fits" are 16 px. |
| REQ-lead-07 | Done, on main since 12:03. |
| REQ-lead-02 | Done in both places since 11:00. |

## Heads-up
- With buttons at 560 x 720 the sticky bar is 68 px and can still sit over the last line of the money panel until the page is scrolled; the "receives" amount itself stays visible with the stage brief.
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
