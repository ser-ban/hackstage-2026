# L2, step 2: the two model calls

**Session:** lead, L2. **Branch:** `lead/server` (the human merges it to `main` after each green step). **Window:** about 11:30 to 13:00.

## Goal

Put the two model calls behind the same endpoints: call 1 turns the brief into a `ParsedBrief`;
call 2 reranks the candidates and writes one reason each. Whenever a call is slow, fails or
returns something invalid, the plain-code matcher answers instead and the user never sees an error.

## Read first

`docs/05-ai-pipeline.md` end to end. It states the requirements for both prompts, the schemas,
timeouts, retry rule and the provider-neutral function. Then the provider's current official
documentation for structured output, timeouts and retries: read it now, do not write an adapter
from memory.

## Build, in this order

1. The single provider-neutral function and the OpenAI adapter. SDK retries set to zero, explicit
   per-request timeout, structured output with a strict JSON schema, result re-validated with zod.
   Three error kinds only: `timeout`, `provider_error`, `invalid_output`.
2. `pnpm probe` (replace the stub): lists the model ids the key can call, then times a small structured request on
   the candidates the human names. The human picks the two model ids from the probe and puts them
   in environment variables. **No model id is written in any file.**
3. The parse prompt, written now from the requirements, with the worked examples. Wire it into
   `briefs/parse` with the timeout, the single retry and the heuristic fallback.
4. The rerank prompt, written now from the requirements. Candidates go in under the static
   aliases `c01` to `c40` and evidence under `cap1` to `cap3`; real handles never appear in model
   output. The model does not set `fitLevel`: code does. Wire it into `shortlists`.
5. Only if the human has an Anthropic key: the second adapter, used as the retry target. Read the
   current SDK documentation for structured output and thinking settings first; several older
   parameters are rejected by current models.
6. A minimum display time for cached or very fast answers (parse 700 ms, shortlist 2 500 ms), so
   the visual always has time to play.

## Done when

- The 12 rehearsed briefs and 8 freestyle ones (from DATA-QA, or invented) each return a shortlist
  with `source: "ai"` inside the latency budget; the human has read every reason.
- Pulling the network cable mid-request still returns a shortlist, with `source: "fallback"`.
- The stage brief `s01` puts `tiktok:tavo` and `tiktok:ada.solc` in the roster list with
  `source: "ai"` in five runs out of five. If it does not, tell the human before anything is cached.
- With no key in the environment the server starts and behaves exactly as after step 1.
- `pnpm verify` green; pushed and merged to `main`; staging smoke passes.

## Report

p50 and worst latency per call from the probe; the chosen model class (not the key); reasons that
read badly, verbatim, for the human to judge; what is not yet guarded (that is the next prompt).
