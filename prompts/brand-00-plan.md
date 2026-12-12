# BRAND, phase 0: plan, no code

**Role:** BRAND (default Octav). **Branch:** `build/brand`. **Window:** Sat 10:00 until the skeleton is on `main` (10:30, at the latest 10:40).

## Goal

Write the build plan for the brand flow so that, when the skeleton lands, you start coding
against real interfaces with an ordered list in which every step ends in something visible.
**Write no code in this phase.** The lead is creating the project right now; code written before
it lands would have to be thrown away.

## Read (in this order)

1. `docs/00-decisions.md`
2. `docs/02-product.md`: the rules for every screen, then screens A0 to A4 in full, and skim B0, B1, A5 so you know where your offers go
3. `docs/04-contracts.md`: ParsedBrief, Coverage, the parse and shortlist responses, Offer, the state machine, the endpoints you call
4. `docs/03-architecture.md`: the folder tree, the hooks and the shared functions you will use
5. `docs/07-design.md`: tokens, stage legibility, and section 4, the only definition of the UI primitives
6. `docs/08-match-field.md`: only the component contract (section 3) and the caption table (section 2.2), which says what the Field renders itself and what you render (you mount it, you do not build it)
7. `docs/09-build-plan.md`: the checkpoints and the definition of done

## Write `docs/plans/brand.md` with

1. Routes you own and what each renders (`/brand`, `/brand/c/:campaignId`; the link to the summary).
2. Component tree with file names under `web/src/features/brand/`.
3. For each component: which hooks and primitives it uses, what local state it holds, its four states.
4. How request state maps to the `MatchField` `status` prop, and what you do with `onFocus` and `onResolved`.
5. Build order, each step ending in something you can show. Step 1 must be: the composer submits a brief and the parsed brief renders as read-only chips from the real endpoint. Mark for each step the "done when" lines from `02-product.md` it satisfies.
6. What you will not build (copy the CUT items so nobody adds them later).
7. Open questions for the lead, each answerable in one line. Ask about anything in the contracts that your screens need and cannot find.

Keep it under two pages. Run `git branch --show-current` first: if it is not `build/brand`, stop
and tell your human. Commit the plan on your branch. Your AI log is `docs/ai-log/<first-name>.md`
with your human's first name; ask if you do not know it. Then tell your human it is ready to review.

## Then

The skeleton is already on `main`, so this phase is capped at 10 minutes (`START.md` step 3). Put
your open questions on your board (`docs/board/README.md`) instead of waiting for a meeting, and
continue at once with the next prompt in your row of `START.md`. Your human reads the plan while
you build and tells you what to cut.
