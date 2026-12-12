# L2, step 1: the plain-code matcher

**Session:** lead, L2. **Branch:** `lead/server` (small commits; the human merges it to `main` after each green step). **Window:** about 10:50 to 11:20.

## Goal

Replace the fixture logic behind `briefs/parse` and `shortlists` with the
plain-code matcher: any brief typed by anyone returns real profiles from the dataset, with honest
coverage, in under a second, with no model call. This matcher is never removed: it is the
fallback tier and the mode every builder's laptop runs in.

## Read first

`docs/05-ai-pipeline.md` (flow, fallback tier, coverage, out-of-coverage paths),
`docs/04-contracts.md` (ParsedBrief, Coverage, candidates, shortlist shapes),
`docs/06-data.md` (schema, lanes, `data:check` rules).

## Build, in this order

1. `pnpm data:check` (replace the stub): the checks listed in `06-data.md`, printing the niche by platform matrix.
   Run it on the roster; report what it finds; do not edit the data to make it pass.
2. Heuristic parser: niche term dictionary in Romanian and English, platform names, city list
   taken from the data, budget and count patterns, language guess,
   `not_a_brief` for input with no usable signal. Every text comparison (keywords, cities, niche
   terms, the cache key later) normalises both sides the same way: NFD, strip combining marks,
   lowercase. The roster text has Romanian diacritics; a brief may or may not.
3. Strict filter, the relaxation order, coverage levels, naive score, lane quotas for the
   candidate list (16 roster and 24 index when an index file exists, else up to 40 roster).
4. Template reasons and evidence chips built from data fields; the roster list rule (at least one
   managed profile and one independent when the candidates include them); estimates and anchors;
   `fitLevel` by the code rule in `04-contracts.md`.
5. Tests: filter, relaxation order, the three coverage levels, the roster list rule.

## Done when

- Ten different briefs typed by hand (two in Romanian slang, one out of scope, one not a brief)
  each return a sensible answer or the designed refusal, never an error.
- `source` is `fallback` and no item claims `reasonSource: "ai"`.
- The stage brief `s01` (`06-data.md` section 5.2) puts `tiktok:tavo` and `tiktok:ada.solc` in the
  roster list through the ordinary rules. If it does not, tell the human: the fix is in the term
  dictionary, the brief wording or the data, never a special case for those two ids.
- `pnpm verify` is green, `lead/server` is pushed and merged to `main`; the human announces
  "matcher is live".

## Report

Coverage matrix from `data:check`; the ten briefs and what each returned in one line; open issues.
