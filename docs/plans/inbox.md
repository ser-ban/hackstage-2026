# Plan: INBOX (Miriam)

Written Sat 10:43 against the skeleton on `main` (11a5d90). Specification: `docs/02-product.md`
B0, B1, A5. Everything below lives in `web/src/features/inbox/` and, later, `web/src/features/deal/`.

## 1. Routes

| Route | Renders |
|---|---|
| `/inbox?view=` | `InboxLayout` with the list at full column width. `view` = `mgr_label` (default) / `mgr_agency` / `independent`; an unknown value falls back to `mgr_label` |
| `/inbox/o/:offerId` | `InboxLayout` with the detail. From 900 px: two panes (list 360 px with the selected row ringed, detail). Under 900 px: the detail replaces the list; Back goes to `/inbox?view=` + (`offer.managerId ?? "independent"`) |
| `/brand/c/:campaignId/summary` | `DealPage` (phase 2, section 7) |

`/inbox` is one layout route with two children, so the list and its poll stay mounted when a row
is opened.

## 2. Components (inbox)

| File | Uses | Local state | Four states |
|---|---|---|---|
| `routes.tsx` | layout route + children | none | |
| `copy.ts` | every string of B0 and B1, verbatim; functions for the ones with slots | | |
| `view.ts` (pure) | `InboxView`, `parseView(search)`, `viewOfOffer(offer)`, `groupOffers(offers)` into New / Waiting on brand / Accepted / Declined, server order kept. Unit-tested | | |
| `InboxLayout.tsx` | `PageShell area="inbox"`, `useMeta`, `useOffers({ inbox: view })`, `useNewOfferIds(offers, view)`, `Outlet` | none (view comes from the URL, or from the open offer) | passes the query down |
| `InboxList.tsx` | `Tabs` (labels from `useMeta().managers` + "Independents"), header line or the Independents note, groups, `OfferRow` | none | loading: `Skeleton` rows of 72 px; empty: `EmptyState`; error with no data: `ErrorState` + Retry; failed refetch: list stays (shell shows "Reconnecting.") |
| `OfferRow.tsx` | `Avatar`, `StatusPill viewer="manager"`, `deliverableLabel`, `relativeTime`, `formatEur` through `Money` plain, `AiMark` for the reason at 860 px and wider | none | `live` + rise-in when its id is in the new set; unread dot while `sent`; no gold |
| `OfferDetail.tsx` | `useOffer(id)`, `useOfferAction()`; sends `view` once per offer id on mount; `Quote`, `FitTag`, `AiMark`, `EvidenceChips`, `ContentEntry viewer="manager"` on accepted (REQ-lead-02) | none | loading: `Skeleton` blocks; error / unknown id: `ErrorState` + Back; populated |
| `breakdown.ts` (pure) | `offerBreakdown(feeCents, payee)`, `MANAGER_COMMISSION_BPS`; returns the lines of the per-status table for an offer and an optional counter draft. Unit-tested on TAVO 3 500 / 4 000 and Ada Solc 1 500 | | |
| `MoneyBreakdown.tsx` | `Surface level={2}`, `Money` (one gold `xl` on the "receives" row, `money-wash` behind it), lines from `breakdown.ts` | none | still panel, values cross-fade |
| `PriceCheck.tsx` | `priceVerdict(currentPriceCents, anchorCents)`, `Money`, `AnchorLabel` (full form when `anchorKind` is `estimate`) | none | |
| `OfferActions.tsx` | `allowedActions(offer, "manager")`, `Button` ink / ghost / danger, `Stepper` "Your counter" (step 50, prefill suggested counter or current price), status line after an action | `counterOpen`, `draftCents` (lifted to `OfferDetail` so the breakdown recomputes) | pending: `Button loading`; a refused action (409): re-read the offer, buttons follow `allowedActions` |

## 3. The arrival

`InboxLayout` calls `useNewOfferIds(offers, view)` exactly as `03-architecture.md` defines it and
passes the set to the list. A row whose id is in the set mounts with the rise-in (`dur-move`,
opacity and 8 px, off under reduced motion) and gives its `StatusPill` `live`. No toast, no
detection of my own. Because the layout stays mounted and the hook's memory is module-level,
first load, a tab switch and Back from the detail do not replay it.

## 4. Three views, one component

`InboxList` takes `view`. The `Tabs` value is the `?view=` value; `onChange` sets the search
param (replace). The query is `useOffers({ inbox: view })`; nothing is filtered on the client.
Manager views show "{manager}. {r} on the roster. Example." from `useMeta().managers`;
`independent` shows only the demo note. All actions use `actor: "manager"` in every view.

## 5. Build order

| # | Step, ends in something visible | "Done when" lines it serves |
|---|---|---|
| 1 | `/inbox` lists the seeded offers from `useOffers({ inbox: view })`: tabs, header / note, groups, rows with amount, pill, time, unread dot; four states. **11:30 checkpoint, first publish to `main`** | B0: each view shows only its own offers; the Independents note is visible |
| 2 | Arrival on the row (rise-in + `live`), row opens `/inbox/o/:offerId` | B0: new offer within about 2 s, no replay on load / tab / Back; opening a row |
| 3 | Offer detail: brief, terms, fit, money breakdown per payee and status, price check; `view` action on open; Back link. Two panes from 900 px | B1: TAVO 3 500 gives 700 / 2 800 and the "500 under" line; Ada Solc 90 / 1 410 "Meets the rate card."; payee from the offer |
| 4 | Accept and Decline from `allowedActions`, status line, `ContentEntry` on accepted | B1: tracker reflects each action; "Agreed 4 000" after the brand accepts |
| 5 | Counter: `Stepper`, live breakdown on the draft, "Send counter" disabled at the current price, countered first line struck through | B1: counter at 4 000 gives 800 / 3 200; Ada prefilled 1 500 and disabled |
| 6 | SHOULD, only after the 18:00 click-through: tab counts, message from the brand, note on decline / counter, 390 px pass | |
| 7 | Phase 2 (`prompts/inbox-02-deal.md`), planned 16:00: `features/deal/` | A5 |

## 6. Not built (CUT)

Search, bulk actions, roster editing, assignment, calendar, settings (B0). The `events` list,
chat, editing other terms, forwarding to the artist, e-signature (B1). PDF generation,
e-signature, payment, escrow, VAT, social contributions (A5). No second counter, no control to
change the commission.

## 7. Later: `web/src/features/deal/` (A5)

`DealPage.tsx` (`useDeal(campaignId)`, states empty / partial / ready / loading / error, heading
and the permanent tag), `InvoiceBlock.tsx` (lines, subtotal, fee, total + `vatNote`),
`ContractingRows.tsx` (one row per line, "Preview contract", `ContentEntry viewer="brand"`),
`CountersRow.tsx` (creators, invoice, contracts, tax, budget from `totals`; nothing summed here),
`ContractPreview.tsx` (`Dialog size="md"` holding one `Paper watermark="MODEL"`, Romanian title
with "(model)", body lines from the `DealLine`, footnote `deal.disclaimer`), `copy.ts`. Print
button last.

## 8. Open questions for the lead (on the board as Q-inbox-NN)

1. `/inbox` from 900 px with no offer open: I render the list at full width and switch to two
   panes only on `/inbox/o/:offerId`, so no "select an offer" string is needed. OK?
2. Decline is one click, no confirmation (the note dialog is a SHOULD). It is terminal; OK for the
   stage, or do you want the confirm `Dialog` in the MUST path?
3. `PageShell identity` in the inbox: manager name + `contact` from `useMeta().managers` for the
   two manager views, none for Independents. OK?
4. An unknown offer id on `/inbox/o/:id` has no string in 02: I show `ErrorState` (default title)
   with a Back link. OK?
