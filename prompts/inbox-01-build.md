# INBOX, phase 1: build the manager inbox

**Role:** INBOX (default Miriam). **Branch:** `build/inbox`. **Starts:** when the lead announces the skeleton is on `main`.

## Goal

Build the manager's side, in the order of your reviewed plan: the inbox list with its three views,
the offer detail with the money broken down, and accept, counter and decline. The most memorable
moment of the demo happens on your screen: an offer sent on the brand's laptop appears here about
a second later, with the label's commission and the artist's amount already worked out.

## First five minutes

Merge `origin/main` into your branch, run `pnpm install`, then `pnpm dev`. Open `/inbox`. The
server already holds seeded offers (every status appears in at least one view), so your first
screen has real data at once.
Read `web/src/ui/` and `web/src/lib/` once, so you use what exists.

## Specification

`docs/02-product.md` screens B0 and B1 are the specification: layout, states, exact strings and
the "done when" list for each. `docs/plans/inbox.md` is your order of work. `docs/07-design.md` is
how it must look. `docs/04-contracts.md` is the only source of shapes; which buttons exist for an
offer comes from the shared state machine, never from your own conditions.

## You may write

`web/src/features/inbox/` only for now (plus your plan and your AI log). Need a primitive, hook or
field that does not exist? Build it under `web/src/features/inbox/_local/`, write a request to the lead on your board
(`docs/board/inbox.md`, see `docs/board/README.md`), keep going.

## Checkpoints you are measured against

| Time | You show |
|---|---|
| 11:30 | Inbox lists the seeded offers from the real endpoint, with status and amount. First merge to `main` |
| 13:00 | Meet test 1: an offer the lead creates through the API appears in your inbox on a second machine without a reload |
| 14:00 | Offer detail with the money breakdown for a managed profile and for an independent. On staging |
| 15:00 | Meet test 2: an offer sent from the brand's drawer is accepted here, and the brand's tracker shows it within about 2 s |
| 16:00 | Every "done when" line for B0 and B1 passes. Start `prompts/inbox-02-deal.md` |
| 17:00 | Tripwire: if B0 and B1 are not done, tell the lead; the booking summary moves to BRAND |

## Rules that matter most here

- All money arithmetic comes from `shared/money` (`offerBreakdown`), `shared/pricing`
  (`priceVerdict`) and the offer itself. Never compute a percentage in a component. The breakdown follows the per-status table
  in `02-product.md` B1 and recomputes as the manager changes the counter amount.
- Exactly one gold amount in the breakdown: the "receives" row, at the largest figure size. Every
  other amount is plain ink. List rows carry no gold.
- The arrival plays once per new offer (the row rises in, a violet dot and the word "Live" for
  10 s, no toast), driven by `useNewOfferIds`.
- The "Reconnecting." notice belongs to the shell; the inbox renders none of its own.
- Opening an offer marks it viewed. A button that would be refused by the server is not rendered.
- A failed refresh never blanks the list.
- Merge `main` into your branch at least hourly. Merge to `main` whenever a screen works end to
  end, at least every 90 minutes, only with `pnpm verify` green.

## When something is not specified

Choose the simplest thing that keeps the demo path working, note it in your report, continue.

## Report after each session

Screens and states done against the "done when" lists; what you verified by hand; open board
requests; what you would cut first if time runs out.
