// The guards of docs/15-content-addon.md section 4, in code: schema and lengths, three distinct
// formats, the banned words. A concept that fails is replaced by the template of a format not
// yet used; with two failures the whole plan is the fallback.
import { CONCEPT_IDS, ConceptSchema, type Concept, type ConceptFormat } from "../../shared/contracts";
import { hasBannedWord } from "./banned";
import type { ContentInput } from "./input";
import { fallbackConcepts, formatsFor, templateConcept } from "./templates";

export { BANNED_WORDS, hasBannedWord } from "./banned";

export function conceptTexts(concept: Concept): string[] {
  return [concept.title, concept.hook, ...concept.beats, ...concept.onScreenText, concept.caption, concept.sound, concept.whyItFits];
}

/** One concept: the schema with its lengths, then the banned words. */
export function conceptPasses(candidate: unknown): candidate is Concept {
  const parsed = ConceptSchema.safeParse(candidate);
  if (!parsed.success) return false;
  return !conceptTexts(parsed.data).some(hasBannedWord);
}

export interface GuardedConcepts {
  concepts: Concept[];
  source: "ai" | "fallback";
}

/**
 * Runs the guards over a model answer. `candidates` is whatever the model returned as its
 * concepts. Zero failures: the answer, as `ai`. One failure: that slot gets a template, still
 * `ai`. Two or more, or not three items: the template fallback.
 */
export function guardConcepts(candidates: unknown, input: ContentInput): GuardedConcepts {
  const fallback: GuardedConcepts = { concepts: fallbackConcepts(input), source: "fallback" };
  if (!Array.isArray(candidates) || candidates.length !== 3) return fallback;

  const used = new Set<ConceptFormat>();
  const kept: Array<Concept | null> = candidates.map((candidate) => {
    if (!conceptPasses(candidate) || used.has(candidate.format)) return null;
    used.add(candidate.format);
    return candidate;
  });
  const failures = kept.filter((concept) => concept === null).length;
  if (failures >= 2) return fallback;

  // The spare formats, in this offer's own order, so the replacement is stable.
  const spare = formatsFor(input.offerId, 5).filter((format) => !used.has(format));
  const concepts = kept.map((concept, i) => {
    const id = CONCEPT_IDS[i];
    if (concept) return { ...concept, id };
    return templateConcept(spare.shift() as ConceptFormat, id, input, i);
  });
  return { concepts, source: "ai" };
}
