// MODEL CALL 3 (docs/15-content-addon.md section 4): three concepts for a deal, or for a song of
// the studio. One function for both inputs:
//
//   1. a saved run for exactly this input answers first, in every mode (the stage examples);
//   2. else, when the model step is live, one call through the shared `callModel` (task
//      `content_plan` or `studio_plan`, strict JSON schema, 8 000 ms, no retry here);
//   3. the answer goes through `inspectConcepts`: one failed concept is replaced by a template,
//      two give the whole template plan;
//   4. on a timeout, a provider error, the kill switch, an open breaker or no key: the templates.
//
// The function never throws: the endpoints that use it never answer 5xx.
import type { Concept } from "../../shared/contracts";
import type { AiRuntime } from "../ai/runtime";
import { ModelError } from "../ai/types";
import { fallbackFor } from "./fallback";
import { inspectConcepts } from "./guards";
import type { ConceptInput } from "./input";
import { conceptsRequest, ConceptsOutputSchema, CONTENT_TIMEOUT_MS } from "./prompt";
import type { SavedRuns } from "./saved-runs";

export { CONTENT_TIMEOUT_MS };

export interface GeneratedConcepts {
  concepts: Concept[];
  source: "ai" | "fallback";
}

export interface GenerateDeps {
  /** The run-time state of the model step. Absent: the templates answer. */
  ai?: AiRuntime | null;
  /** The saved runs of data/cache/content/. Absent: none. */
  saved?: SavedRuns | null;
  /** The timeout of the call. Default 8 000 ms; tests shorten it. */
  timeoutMs?: number;
}

export type ConceptGenerator = (input: ConceptInput) => Promise<GeneratedConcepts>;

export async function generateConcepts(input: ConceptInput, deps: GenerateDeps = {}): Promise<GeneratedConcepts> {
  const fallback = (): GeneratedConcepts => ({ concepts: fallbackFor(input), source: "fallback" });
  try {
    const saved = deps.saved?.find(input);
    if (saved) {
      deps.ai?.recordCacheHit();
      return { concepts: saved, source: "ai" };
    }
    const ai = deps.ai;
    if (!ai || !ai.shouldCallModel()) return fallback();

    const request = { ...conceptsRequest(input), timeoutMs: deps.timeoutMs ?? CONTENT_TIMEOUT_MS };
    let answer: unknown;
    try {
      answer = (await ai.callModel(request, ConceptsOutputSchema)).data.concepts;
      ai.recordOutcome(true);
    } catch (error) {
      ai.recordOutcome(false);
      const why = error instanceof ModelError ? `${error.kind} after ${error.ms} ms` : "the call failed";
      console.warn(`[content] ${request.task}: ${why}; answering from the templates.`);
      return fallback();
    }

    const report = inspectConcepts(answer, input);
    if (report.problems.length > 0) {
      console.warn(`[content] ${request.task} guards (${report.source}): ${report.problems.join(" | ")}`);
    }
    return { concepts: report.concepts, source: report.source };
  } catch (error) {
    console.error("[content] generating concepts failed; answering from the templates.", error);
    return fallback();
  }
}

/** The generator a route hands to the plan store and the studio. */
export function conceptGenerator(deps: GenerateDeps): ConceptGenerator {
  return (input) => generateConcepts(input, deps);
}
