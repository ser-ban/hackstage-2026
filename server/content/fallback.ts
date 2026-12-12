// One door to the plain templates for both inputs: a deal (templates.ts) and a song of the
// studio (song-templates.ts). The seam and the guards go through here.
import type { Concept, ConceptFormat, ConceptId } from "../../shared/contracts";
import { isSongInput, type ConceptInput } from "./input";
import { songFallbackConcepts, songFormatsFor, songTemplateConcept } from "./song-templates";
import { fallbackConcepts, formatsFor, templateConcept } from "./templates";

/** The whole fallback: three concepts, three formats. */
export function fallbackFor(input: ConceptInput): Concept[] {
  return isSongInput(input) ? songFallbackConcepts(input) : fallbackConcepts(input);
}

/** All five formats in this input's own stable order; the first three are its fallback. */
export function formatOrderFor(input: ConceptInput): ConceptFormat[] {
  return isSongInput(input) ? songFormatsFor(input.song, 5) : formatsFor(input.offerId, 5);
}

/** One template concept, used when the guards replace a failed one. */
export function templateFor(format: ConceptFormat, id: ConceptId, input: ConceptInput, index: number): Concept {
  return isSongInput(input) ? songTemplateConcept(format, id, input) : templateConcept(format, id, input, index);
}
