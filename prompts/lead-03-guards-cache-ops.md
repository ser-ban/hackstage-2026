# L2, step 3: guards, cache, kill switch, the ops page

**Session:** lead, L2. **Branch:** `lead/server` (the human merges it to `main` after each green step). **Window:** about 13:30 to 16:00.

## Goal

Make the model step impossible to embarrass us with: nothing invented reaches the screen, a
rehearsed brief is instant and identical every time, and one switch turns the model off without a
deploy.

## Read first

`docs/05-ai-pipeline.md`: guards, the fallback tier and kill switch, caching, abuse paths.
`docs/04-contracts.md`: admin endpoints. `docs/09-build-plan.md`: smoke and promotion ritual.

## Build, in this order

1. Every guard of `05-ai-pipeline.md` section 7, by the names used there (Id, Lane, Data, Evidence
   render, Number, Money, Length, Count, Mix, Fit level, Label), each with one test that feeds it a violating
   output. Do not add a guard that is not in that table and do not skip one.
2. Memory cache and committed cache with the keys described; `pnpm cache:warm` (replace the stub) for the rehearsed
   briefs. A human reads each result before the cache files are committed.
3. `AI_MODE` (`live`, `cache_only`), switchable at run time through the admin endpoint; the
   circuit breaker; rate limits on the two model-backed endpoints; the global call ceiling.
4. `/ops` (the one place you write under `web/`: `web/src/app/ops/`): one password field for the
   admin token (kept in `sessionStorage` under `ops.token`, sent as `x-admin-token`), health, AI
   mode toggle, two buttons "Reset" (seed with the demo campaign) and "Stage reset" (seed without
   `cmp_demo`), the last 20 model calls, and the visual mode switch (`canvas` / `dom`). Plain is fine.
5. `pnpm smoke <baseUrl>` extended to walk: health, parse a rehearsed brief, shortlist, create two offers,
   view, counter, accept, fetch the deal, assert the `cmp_demo` totals, reset.

## Done when

Each guard has a failing-input test that passes; the kill switch flips from `/ops` and the next
brief answers from cache or the matcher; smoke is green against staging; pushed.

## Report

Guard tests and results; cache keys warmed; what the smoke covers; anything a guard replaced with
a template during your testing, verbatim.
