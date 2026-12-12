# INBOX, phase 0: plan, no code

**Role:** INBOX (default Miriam). **Branch:** `build/inbox`. **Window:** Sat 10:00 until the skeleton is on `main` (10:30, at the latest 10:40).

## Goal

Write the build plan for the manager's inbox so that, when the skeleton lands, you start coding
against real interfaces with an ordered list in which every step ends in something visible.
**Write no code in this phase.** The lead is creating the project right now; code written before
it lands would have to be thrown away.

## Read (in this order)

1. `docs/00-decisions.md`
2. `docs/02-product.md`: the rules for every screen, then screens B0, B1 and A5 in full, and skim A3 and A4 so you know what the brand sends and sees
3. `docs/04-contracts.md`: Offer, the state grid, the price verdict, the deal view-model with its arithmetic, the endpoints you call
4. `docs/03-architecture.md`: the folder tree, the hooks and the shared functions you will use (`allowedActions`, `priceVerdict`, `offerBreakdown`, `useNewOfferIds`)
5. `docs/07-design.md`: tokens, the paper surface for documents, stage legibility, and section 4, the only definition of the UI primitives
6. `docs/09-build-plan.md`: the checkpoints and the definition of done

## Write `docs/plans/inbox.md` with

1. Routes you own and what each renders (`/inbox`, `/inbox/o/:offerId`, later `/brand/c/:campaignId/summary`).
2. Component tree with file names under `web/src/features/inbox/` (and, as a later section, `web/src/features/deal/`).
3. For each component: which hooks and primitives it uses, what local state it holds, its four states.
4. Where the arrival plays. Detection is not yours to design: use the hook `useNewOfferIds(offers, key)` exactly as `03-architecture.md` defines it; do not write your own.
5. How the three inbox views are one component with a filter. The tab value is the `?view=` value: `mgr_label`, `mgr_agency` or `independent`.
6. Build order, each step ending in something you can show. Step 1 must be: the inbox lists the seeded offers from `useOffers({ inbox: view })`. Step 2: offer detail with the money breakdown. Then accept, counter, decline. Mark for each step the "done when" lines from `02-product.md` it satisfies.
7. What you will not build (copy the CUT items).
8. Open questions for the lead, each answerable in one line.

Keep it under two pages. Run `git branch --show-current` first: if it is not `build/inbox`, stop
and tell your human. Commit the plan on your branch. Your AI log is `docs/ai-log/<first-name>.md`
with your human's first name; ask if you do not know it. Then tell your human it is ready to review.

## Then

The skeleton is already on `main`, so this phase is capped at 10 minutes (`START.md` step 3). Put
your open questions on your board (`docs/board/README.md`) instead of waiting for a meeting, and
continue at once with the next prompt in your row of `START.md`. Your human reads the plan while
you build and tells you what to cut.
