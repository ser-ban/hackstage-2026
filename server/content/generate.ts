// THE SEAM FOR MODEL CALL 3 (docs/15-content-addon.md section 4).
//
// Today no model call exists in this repository, so `generateConcepts` answers from the plain
// templates and every plan is `source: "fallback"`. When the provider-neutral model function of
// docs/05-ai-pipeline.md lands, this is the only file that changes:
//
//   1. build the prompt from `input` (brief text, title and language; brand; deliverable type
//      and quantity; the profile's name, kind, niches, city, bio and three captions);
//   2. call the model with a timeout of CONTENT_TIMEOUT_MS, in `cache_only` mode skip the call;
//   3. return `guardConcepts(answer.concepts, input)`: the guards replace one failed concept
//      with a template and fall back to the templates when two fail;
//   4. on a timeout, a provider error or a missing key, return the fallback as below.
//
// The function never throws: the content-plan endpoint never answers 5xx.
import type { Concept } from "../../shared/contracts";
import type { ContentInput } from "./input";
import { fallbackConcepts } from "./templates";

export const CONTENT_TIMEOUT_MS = 8_000;

export interface GeneratedConcepts {
  concepts: Concept[];
  source: "ai" | "fallback";
}

export async function generateConcepts(input: ContentInput): Promise<GeneratedConcepts> {
  return { concepts: fallbackConcepts(input), source: "fallback" };
}
