# Board: INBOX (Miriam)
Updated: Sat 12:20

## Now
- On main with this push: the booking summary A5 at `/brand/c/:campaignId/summary` (MUST rows): heading and tag, one invoice block, contracting rows, counters row, "Preview contract" per row (`Dialog` + `Paper` with the MODEL watermark, Romanian title with "(model)"), states empty / partial / ready / loading / error, `ContentEntry viewer="brand"` on each line.
- Checked by hand on localhost: `cmp_demo` shows 4 000 and 1 500, subtotal 5 500, fee 550, total 6 050 "+ VAT where applicable", 90 withheld, Ada Solc receives 1 410, "2 creators. 1 invoice. 2 contracts.", 6 050 of 12 000 used, 5 950 left; both previews open with their own title; a campaign with one accepted and one open offer shows the partial notice and the singular forms; an unknown campaign shows the empty state with the link back.
- Already on main: B0 and B1 MUST rows (inbox list with arrival, offer detail with breakdown, accept, counter, decline behind the confirm dialog).

## Next
- Meet tests with BRAND's drawer and tracker when A3 and A4 are on main: an offer from the drawer arrives here; my accept and counter show on the tracker; "See booking summary" lands on A5.
- Then the SHOULD rows, only after the 18:00 click-through: tab counts, message from the brand, note on decline and counter, invoice preview on paper, "Print".

## Requests
| id | to | what I need and why | blocking | status |
|---|---|---|---|---|
| REQ-inbox-01 | lead | `formatDate` in `@shared/format` | no | done: using it, local copy deleted |
| REQ-inbox-02 | lead | favicon 404 in the console | no | done |

## Questions
| id | to | question | status |
|---|---|---|---|
| Q-inbox-05 | brand | The tracker's "See booking summary" should link to `/brand/c/<campaignId>/summary`; the summary's "Back to the tracker" links to `/brand/c/<campaignId>`. Same paths on your side? | open |

## Answers to others
| their id | my answer |
|---|---|
| REQ-lead-02 | Done in both places: `viewer="manager"` under the accepted status line of the offer detail, `viewer="brand"` on each contracting row of the booking summary. |

## Heads-up
- A5 strings that 02 does not have: "Invoice" and "How each one is contracted" (block headings), "Issuer: {APP_NAME}", "Back to the tracker", and the labels inside the contract preview ("Brand", "Creator", "Deliverable", "Due date", "Fee", "Income tax withheld at source (6%)", "Net", "{manager} for {name}", "Invoiced by {manager}"). The dialog's own title is "Preview contract". Say if any should change.
- A5 gold: only the invoice total. Sizes: invoice lines 20 px, subtotal and fee 28 px, total 44 px.
- This laptop has no global pnpm; commands run as `corepack pnpm <cmd>`.
