// Layer 2 of docs/15-content-addon.md: when the control "Generate preview" may exist at all, and
// what the page says about a preview's voice, face and inputs.
import { conceptPreviewKind, type Concept, type ContentPlan, type ContentPreview, type PreviewClipKind } from '@shared/contracts';
import { copy, previewCopy } from './copy';

type PlanForPreview = Pick<ContentPlan, 'mediaPolicy' | 'approvedConceptId' | 'preview'> & { faceReference?: ContentPlan['faceReference'] };

/**
 * The kind of preview this concept can have on this plan, or null. A faceless format always has
 * one. A format that puts the creator on camera has one, a talking clip, only when the creator
 * has a face reference (`plan.faceReference`).
 */
export function previewKindOf(plan: { faceReference?: ContentPlan['faceReference'] }, concept: Pick<Concept, 'format'>): PreviewClipKind | null {
  return conceptPreviewKind(concept, (plan.faceReference ?? null) !== null);
}

/**
 * The preview control exists only on the approved concept, only when the manager has allowed
 * generated media, only when that concept can have a preview (`previewKindOf`), and only when the
 * server says it can make or serve one right now (`preview.available`).
 */
export function previewOffered(plan: PlanForPreview, concept: Pick<Concept, 'id' | 'format'>): boolean {
  return plan.preview.available && plan.mediaPolicy === 'preview_allowed' && plan.approvedConceptId === concept.id && previewKindOf(plan, concept) !== null;
}

/**
 * The manager has allowed a preview and approved a concept that can have one, and the server cannot
 * make or serve it right now (no provider, the kill switch, the ceiling on jobs): nothing exists
 * and nothing can be started. The page then says so in the place of the control, so the choice the
 * manager made does not end in silence.
 */
export function previewUnavailable(plan: PlanForPreview, concept: Pick<Concept, 'id' | 'format'>): boolean {
  if (plan.mediaPolicy !== 'preview_allowed' || plan.approvedConceptId !== concept.id || previewKindOf(plan, concept) === null) return false;
  return plan.preview.status === 'none' && !plan.preview.available;
}

/** The preview area is on screen while there is something to show or to start. */
export function previewShown(plan: PlanForPreview, concept: Pick<Concept, 'id' | 'format'>): boolean {
  if (plan.mediaPolicy !== 'preview_allowed' || plan.approvedConceptId !== concept.id || previewKindOf(plan, concept) === null) return false;
  return plan.preview.status !== 'none' || plan.preview.available;
}

/**
 * The brand's side. It never starts a preview, and before the manager has shared one the brand's
 * plan carries its status and nothing else (no clip, no kind, no face reference), so what the
 * brand sees does not depend on the kind: a preview that exists for the approved concept.
 */
export function previewShownToBrand(plan: PlanForPreview, concept: Pick<Concept, 'id'>): boolean {
  return plan.mediaPolicy === 'preview_allowed' && plan.approvedConceptId === concept.id && plan.preview.status !== 'none';
}

/** True on the brand's side while a finished preview has not been shared: the page shows a placeholder and waits. */
export function awaitsRelease(preview: Pick<ContentPreview, 'status' | 'released'>): boolean {
  return preview.status === 'ready' && preview.released !== true;
}

/**
 * What the page says about the voice of a preview. A cloned voice is named as cloned from a
 * consented sample; anything else is a placeholder that the creator replaces. No audio, no line.
 * In a talking clip the voice is inside the clip, so there is no separate audio to ask for.
 */
export function voiceLabel(preview: Pick<ContentPreview, 'audioUrl' | 'voice'> & { clipKind?: ContentPreview['clipKind'] }): string | null {
  if (!preview.voice || (!preview.audioUrl && preview.clipKind !== 'talking')) return null;
  return preview.voice === 'cloned' ? previewCopy.voiceCloned : previewCopy.voicePlaceholder;
}

/**
 * What the page says about the person in a talking clip, by what the face was made from. The
 * line about a consented face names the voice too only when the voice is a consented clone.
 */
export function faceLabel(preview: Pick<ContentPreview, 'clipKind' | 'face' | 'voice'>): string | null {
  if (preview.clipKind !== 'talking' || !preview.face) return null;
  if (preview.face === 'fictional') return previewCopy.faceFictional;
  return preview.voice === 'cloned' ? previewCopy.faceConsented : previewCopy.faceConsentedOnly;
}

/**
 * The lines under the sound control of a faceless clip: the voice, when there is one; the sound
 * bed, named as generated; a song excerpt, named as supplied from outside.
 */
export function soundLabels(preview: Pick<ContentPreview, 'audioUrl' | 'voice' | 'bed' | 'music'>): string[] {
  const lines: string[] = [];
  const voice = voiceLabel(preview);
  if (voice) lines.push(voice);
  if (preview.bed) lines.push(previewCopy.bed);
  if (preview.music) lines.push(previewCopy.music);
  return lines;
}

export interface InputItem {
  /** A thumbnail, when the input is an image. */
  image: string | null;
  line: string;
  kind: 'product' | 'face' | 'voice';
}

/**
 * The "Inputs" row: the product photo; the face reference when the preview is a talking clip,
 * with the same wording as under the player; the voice sample only when the voice is a clone of
 * it and the face line has not named it already.
 */
export function inputItems(plan: Pick<ContentPlan, 'productPhotoUrl' | 'preview'> & { faceReference?: ContentPlan['faceReference'] }, brand: string): InputItem[] {
  const items: InputItem[] = [];
  if (plan.productPhotoUrl) items.push({ image: plan.productPhotoUrl, line: copy.productPhoto(brand), kind: 'product' });
  const face = faceLabel(plan.preview);
  if (face && plan.faceReference) items.push({ image: plan.faceReference.url, line: face, kind: 'face' });
  // The line does not say whose sample it is: the creators of the example roster are fictional.
  const cloned = plan.preview.voice === 'cloned' && (plan.preview.audioUrl !== null || plan.preview.clipKind === 'talking');
  if (cloned && face !== previewCopy.faceConsented) items.push({ image: null, line: copy.voiceSample, kind: 'voice' });
  return items;
}

/** The lines of the "Inputs" row, in order. */
export function inputLines(plan: Parameters<typeof inputItems>[0], brand: string): string[] {
  return inputItems(plan, brand).map((item) => item.line);
}
