// "When to post" for one accepted deal:
//
//   1. a saved sample for exactly this input answers first, in every mode (the stage path);
//   2. else, when the model step is live, one call through the shared `callModel` (task
//      `posting_times`, strict JSON schema, 8 000 ms, no retry here);
//   3. the answer goes through `inspectWindows`; with fewer than two good windows it is refused;
//   4. on a refusal, a timeout, a provider error, the kill switch, an open breaker or no key: the
//      plain rule of thumb for the platform, marked `fallback`.
//
// The function never throws: the endpoint that uses it never answers 5xx.
import type { PostingWindow } from "../../shared/contracts";
import type { AiRuntime } from "../ai/runtime";
import { ModelError } from "../ai/types";
import { fallbackWindows } from "./fallback";
import { inspectWindows } from "./guards";
import type { PostingInput } from "./input";
import { postingRequest, PostingOutputSchema, POSTING_TIMEOUT_MS } from "./prompt";
import type { SavedPostings } from "./saved";

export interface GeneratedPosting {
  windows: PostingWindow[];
  source: "ai" | "fallback";
}

export interface PostingDeps {
  /** The run-time state of the model step. Absent: the rule of thumb answers. */
  ai?: AiRuntime | null;
  /** The saved samples of data/cache/posting/. Absent: none. */
  saved?: SavedPostings | null;
  timeoutMs?: number;
}

export async function generatePosting(input: PostingInput, deps: PostingDeps = {}): Promise<GeneratedPosting> {
  const fallback = (): GeneratedPosting => ({ windows: fallbackWindows(input.platform, input.lang), source: "fallback" });
  try {
    const saved = deps.saved?.find(input);
    if (saved) {
      deps.ai?.recordCacheHit();
      return { windows: saved, source: "ai" };
    }
    const ai = deps.ai;
    if (!ai || !ai.shouldCallModel()) return fallback();

    const request = { ...postingRequest(input), timeoutMs: deps.timeoutMs ?? POSTING_TIMEOUT_MS };
    let answer: unknown;
    try {
      answer = (await ai.callModel(request, PostingOutputSchema)).data.windows;
      ai.recordOutcome(true);
    } catch (error) {
      ai.recordOutcome(false);
      const why = error instanceof ModelError ? `${error.kind} after ${error.ms} ms` : "the call failed";
      console.warn(`[posting] ${input.offerId}: ${why}; answering with the rule of thumb.`);
      return fallback();
    }
    const report = inspectWindows(answer);
    if (report.problems.length > 0) console.warn(`[posting] ${input.offerId} guards: ${report.problems.join(" | ")}`);
    return report.windows ? { windows: report.windows, source: "ai" } : fallback();
  } catch (error) {
    console.error("[posting] the suggestion failed; answering with the rule of thumb.", error);
    return fallback();
  }
}
