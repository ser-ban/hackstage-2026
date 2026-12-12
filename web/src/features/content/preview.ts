// Layer 2 of docs/15-content-addon.md: when the control "Generate preview" may exist at all.
import type { Concept, ContentPlan } from '@shared/contracts';

/** No provider and no saved clip exist yet, so the control is never rendered. Flips with layer 2. */
export const PREVIEW_AVAILABLE: boolean = false;

/**
 * The preview control exists only on the approved concept, only when the manager has allowed
 * generated media, and only when that concept is `previewable`: a generated preview is always
 * faceless, so a concept that puts the creator on camera never has one.
 */
export function previewOffered(
  plan: Pick<ContentPlan, 'mediaPolicy' | 'approvedConceptId'>,
  concept: Pick<Concept, 'id' | 'previewable'>,
  available: boolean = PREVIEW_AVAILABLE,
): boolean {
  return available && plan.mediaPolicy === 'preview_allowed' && plan.approvedConceptId === concept.id && concept.previewable;
}
