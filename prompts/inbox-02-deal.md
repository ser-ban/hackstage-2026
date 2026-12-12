# INBOX, phase 2: the booking summary (contract and invoice)

**Role:** INBOX (default Miriam). **Branch:** `build/inbox`. **Starts:** when B0 and B1 pass their "done when" lists, planned 16:00. If that has not happened by 17:00 this prompt moves to BRAND.

## Goal

Build screen A5: one page that shows the brand what was booked and proves the paperwork is worked
out. One invoice with the platform fee, how each person is contracted, the tax withheld, the
budget used, and a contract preview on paper with a visible "MODEL" watermark. It is a pure
rendering of one server-computed object; you compute nothing.

## Read first

`docs/02-product.md` screen A5 (layout, exact strings, "done when"), `docs/04-contracts.md` the
deal view-model and its arithmetic table, `docs/07-design.md` the paper surface and money type.

## You may write

`web/src/features/deal/` (route `/brand/c/:campaignId/summary`).

## Build, in this order

1. The page reading `useDeal(campaignId)`, with `empty`, `partial` and `ready` states.
2. The invoice block: one line per accepted offer, subtotal, platform fee, total, the deal's
   `vatNote` ("+ VAT where applicable") after the total. No VAT amount anywhere.
3. "How each one is contracted": a row per line, copyright-assignment contract with the 6%
   withheld and the net amount for an individual; services agreement through the manager's
   company with no withholding for managed talent.
4. Budget used and left. The counters: `{k}` creators is `totals.creators`, `{c}` contracts is
   `totals.documents`; you sum nothing.
5. The contract preview: one "Preview contract" button per contracting row, opening a `Dialog`
   that holds one `Paper` with the watermark, the Romanian title with "(model)", the body lines
   listed in `02-product.md` A5 filled from the object, and `deal.disclaimer` as the footnote.
6. (SHOULD, last) A button "Print" that calls the browser's print dialog.

## Done when

The seeded campaign `cmp_demo` shows exactly 5 500 / 550 / 6 050, 90 withheld, 1 410 to Ada Solc,
5 950 left of 12 000, "2 contracts" (one copyright-assignment contract and one services
agreement); partial and empty states render; every "done when" line of A5 passes.

## Report

What passes; what you verified against `cmp_demo`; anything in the view-model you needed and did
not find (write it as a request on your board, do not compute it yourself).
