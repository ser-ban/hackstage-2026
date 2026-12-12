# L2, step 4: hardening for the stage

**Session:** lead, L2. **Branch:** `lead/server` (the human merges it to `main` after each green step). **Window:** about 16:00 to the 00:00 freeze, between merges and reviews.

## Goal

Everything that makes Sunday boring: state that survives a restart, a local mode that needs no
internet, a demo that cannot be left dirty, and checks that run themselves.

## Read first

`docs/03-architecture.md` (failure behaviour), `docs/09-build-plan.md` (promotion ritual, freeze
rules, the cut list in section 11, the stage ladder in section 12), `docs/14-risks.md`.

## Build, in this order. Stop at the freeze wherever you are

1. Deal endpoint (computed since the skeleton): confirm it matches `04-contracts.md` exactly for partial, empty and ready
   states, and that the seeded `cmp_demo` gives 5 500 / 550 / 6 050 / 90 / 5 950 left. The full
   `smoke` of `09-build-plan.md` section 8 (extended in the previous step) is green by 17:30.
2. Seed offers get their timestamps at boot from an age offset, so the inbox always looks recent.
3. Write-through persistence when `DATA_DIR` is set (atomic write), reload at boot, fall back to
   the seed. Cuttable: see the cut list.
4. `pnpm demo:local`: build, serve on `0.0.0.0:8787`, print the LAN address for the second laptop.
5. `pnpm check:paths` (replace the stub): changed files of a branch against that branch's allowed prefixes.
6. Optional: one CI job that runs `pnpm verify` on pushes to `main`.
7. With the human: rehearse the stage ladder of `09-build-plan.md` section 12, rung by rung. Fix what the rehearsal finds, nothing else.

## Done when

A process restart keeps the offers; `demo:local` works with the network off after start; smoke is
green on `demo` after the 21:00 promotion.

## Report

What was built, what was cut, the result of each rung of the stage ladder.
