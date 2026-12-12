// Layer 2 of docs/15-content-addon.md: when the control "Generate preview" may exist at all.
import type { Concept, ContentPlan } from '@shared/contracts';

/**
 * The preview control exists only on the approved concept, only when the manager has allowed
 * generated media, only when that concept is `previewable` (a generated preview is always
 * faceless, so a concept that puts the creator on camera never has one), and only when the server
 * says it can make or serve a preview right now (`preview.available`).
 */
export function previewOffered(
  plan: Pick<ContentPlan, 'mediaPolicy' | 'approvedConceptId' | 'preview'>,
  concept: Pick<Concept, 'id' | 'previewable'>,
): boolean {
  return plan.preview.available && plan.mediaPolicy === 'preview_allowed' && plan.approvedConceptId === concept.id && concept.previewable;
}

/** The preview area is on screen while there is something to show or to start. */
export function previewShown(
  plan: Pick<ContentPlan, 'mediaPolicy' | 'approvedConceptId' | 'preview'>,
  concept: Pick<Concept, 'id' | 'previewable'>,
): boolean {
  if (plan.mediaPolicy !== 'preview_allowed' || plan.approvedConceptId !== concept.id || !concept.previewable) return false;
  return plan.preview.status !== 'none' || plan.preview.available;
}
