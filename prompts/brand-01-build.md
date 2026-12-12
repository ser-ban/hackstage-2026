# BRAND, phase 1: build the brand flow

**Role:** BRAND (default Octav). **Branch:** `build/brand`. **Starts:** when the lead announces the skeleton is on `main`.

## Goal

Build the brand's side, in the order of your reviewed plan: brief composer, the matching wait with
the Field, the shortlist, the offer drawer, the campaign tracker, and the link to the booking
summary. This is the path a juror watches first, and roaming evaluators see it from Saturday
afternoon, so every step you merge must look finished for what it shows.

## First five minutes

Merge `origin/main` into your branch, run `pnpm install`, then `pnpm dev`. Open the role entry
page. Read `web/src/ui/` and `web/src/lib/` once, so you use what exists. With no key on your
laptop the server answers from the plain-code matcher; that is expected and enough.

## Specification

`docs/02-product.md` screens A0 to A4 are the specification: layout, states, exact strings and the
"done when" list for each (the strings the Field renders are in `docs/08-match-field.md`). `docs/plans/brand.md` is your order of work. `docs/07-design.md` is how
it must look. `docs/04-contracts.md` is the only source of shapes.

## You may write

`web/src/features/brand/` only (plus your plan and your AI log). Need a primitive, hook or field
that does not exist? Build it under `web/src/features/brand/_local/`, write a request to the lead on your board
(`docs/board/brand.md`, see `docs/board/README.md`), keep going.

## Checkpoints you are measured against

| Time | You show |
|---|---|
| 11:30 | Composer submits; parsed brief renders as read-only chips from the real endpoint. First merge to `main` |
| 14:00 | Brief to shortlist on real data with the Field mounted (any level). Promoted to the demo URL |
| 15:00 | Meet test: an offer sent from your drawer is answered in the inbox and your tracker shows it within about 2 s |
| 18:00 | Full path to the booking summary link; thin-coverage, not-a-brief and fallback states render |
| 21:00 | Every "done when" line for A0 to A4 passes on staging |
| 00:00 | Feature freeze. After this, fixes for filed issues only |

## Rules that matter most here

- The index lane may be absent. Render its tab only when the response has items. While that tab
  is open nothing on screen shows a euro amount: no price, estimate, budget line, tray, tracker
  or offer control (crop test, decision B4).
- Parsed chips are read-only. To change a result the brand edits the brief text and submits again.
- The Field renders its own count line, funnel line and phase captions. You render the brief
  quote with the parsed slots, the candidate panel line from `onFocus`, and the receipt line.
- No arithmetic in components: totals come from `offerTotals`, quantity from `forQuantity`.
- You mount `MatchField` and pass it props. You never edit `web/src/viz/`.
- Sending an offer uses a client-generated id so a double click cannot create two offers.
- The offer amount field is labelled "Your offer" and prefilled with the anchor.
- Every model-written reason carries `<AiMark>`; template reasons do not.
- Merge `main` into your branch at least hourly. Merge to `main` whenever a screen works end to
  end, at least every 90 minutes, only with `pnpm verify` green.

## When something is not specified

Choose the simplest thing that keeps the demo path working, note it in your report, continue.

## Report after each session

Screens and states done against the "done when" lists; what you verified by hand and at which
window sizes; open board requests; what you would cut first if time runs out.
