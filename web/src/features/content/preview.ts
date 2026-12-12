// Layer 2 of docs/15-content-addon.md: when the control "Generate preview" may exist at all.
import type { Concept, ContentPlan, ContentPreview } from '@shared/contracts';
import { copy, previewCopy } from './copy';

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

/**
 * What the page says about the voice of a preview. A cloned voice is named as cloned from a
 * consented sample; anything else is a placeholder that the creator replaces. No audio, no line.
 */
export function voiceLabel(preview: Pick<ContentPreview, 'audioUrl' | 'voice'>): string | null {
  if (!preview.audioUrl || !preview.voice) return null;
  return preview.voice === 'cloned' ? previewCopy.voiceCloned : previewCopy.voicePlaceholder;
}

/** The lines of the "Inputs" row: the product photo, and the voice sample only when the voice is a clone of it. */
export function inputLines(plan: Pick<ContentPlan, 'productPhotoUrl' | 'preview'>, brand: string): string[] {
  const lines: string[] = [];
  if (plan.productPhotoUrl) lines.push(copy.productPhoto(brand));
  // The line does not say whose sample it is: the creators of the example roster are fictional.
  if (plan.preview.audioUrl && plan.preview.voice === 'cloned') lines.push(copy.voiceSample);
  return lines;
}
