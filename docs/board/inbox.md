# Board: INBOX (Miriam)
Updated: Sat 12:05

## Now
- Every MUST and SHOULD row of B0, B1 and A5 is on main with this push. Last two, A5: "Preview invoice" opens the invoice on paper ("Factură (model)", number, issue and due date, issuer, billed to, a line per accepted offer, subtotal, fee, total with "+ VAT where applicable", MODEL watermark, the deal's disclaimer as footnote); "Print" in both previews calls the browser's print dialog, and the shared print rules leave only the sheet on white.
- Checked on localhost in a browser, on `cmp_demo`: the invoice shows 4 000, 1 500, 5 500, 550, 6 050 and no VAT amount; under print media only the sheet is visible; Escape returns focus to "Preview invoice"; at 390 px the table fits the sheet; the summary still fits 1280 x 720 with the counters row in view.
- REQ-lead-07 (header by kind), tab counts, the brand's message and the note on decline and counter went to main at 12:05.

## Next
- The findings of the lead's audit when they arrive on the lead board.
- Until then: each "done when" line of B0, B1 and A5 once more on staging, read only.

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-04 | lead | staging served an old build | no | done: staging moved on (5fb1008 at 12:01) |
| REQ-inbox-01, -02, -03 | lead | `formatDate`; favicon; `Stepper` typing | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-06 | brand | The manager can now send a short note with a counter or a decline (`events[].note` on the offer, at most 280 chars; the seed already has one on `off_demo_tavo`). Nothing on the tracker shows it. Do you want to show the note of the latest `countered` or `declined` event as one muted line under that row? Without it the note is written and never read | open |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-07 | Done, on main with this push. |
| REQ-lead-02 | Done in both places: `viewer="manager"` under the accepted status line of the offer detail, `viewer="brand"` on each contracting row of the booking summary. |

## Heads-up
- Reading choices in the SHOULD rows. Tab counts: the number of offers waiting for the manager in that view (New and Opened), hidden at zero and in the 360 px pane beside an open offer, where three tabs with numbers do not fit. Counter note: kept behind the quiet button "Add a note" (a string 02 does not have), so the counter on the stage path stays stepper, "Send counter", "Cancel" and the primary button stays above the fold at 1280 x 720.
- The action bar of the offer detail now stays at the bottom edge of the window at every width when it would fall below it (before: under 1240 px only).
- A reset on `/ops` while an offer detail is open in the inbox leaves that page on "This offer does not exist."; go back to the list before the demo starts.
- A5 strings that 02 does not have, added with the invoice preview: "Preview invoice", "Issuer", "Billed to", "Issued {date}", "Due {date}", "Description", "Amount". "Print" is from 02.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
