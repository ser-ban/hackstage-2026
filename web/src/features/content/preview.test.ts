import { describe, expect, it } from 'vitest';
import type { ContentPreview } from '@shared/contracts';
import { faceLabel, inputItems, inputLines, previewKindOf, previewOffered, previewShown, previewUnavailable, soundLabels, voiceLabel } from './preview';

const preview = (over: Partial<ContentPreview> = {}): ContentPreview => ({ status: 'none', kind: null, url: null, posterUrl: null, saved: false, available: true, audioUrl: null, voice: null, clipKind: null, face: null, bed: false, bedUrl: null, music: false, ...over });
const plan = (over: Partial<ContentPreview> = {}) => ({ mediaPolicy: 'preview_allowed', approvedConceptId: 'k2', preview: preview(over) }) as const;

describe('previewOffered', () => {
  it('needs the manager switch, the approved concept, a faceless format and a server that can do it', () => {
    expect(previewOffered(plan(), { id: 'k2', format: 'pov' })).toBe(true);
    expect(previewOffered(plan(), { id: 'k2', format: 'dance' })).toBe(false);
    expect(previewOffered(plan(), { id: 'k1', format: 'pov' })).toBe(false);
    expect(previewOffered(plan({ available: false }), { id: 'k2', format: 'pov' })).toBe(false);
    expect(previewOffered({ ...plan(), mediaPolicy: 'strategy_only' }, { id: 'k2', format: 'pov' })).toBe(false);
    expect(previewOffered({ ...plan(), approvedConceptId: null }, { id: 'k2', format: 'pov' })).toBe(false);
  });
});

describe('previewShown', () => {
  it('shows a running or finished preview even when a new one cannot be started', () => {
    expect(previewShown(plan({ available: false }), { id: 'k2', format: 'pov' })).toBe(false);
    expect(previewShown(plan({ available: false, status: 'rendering', kind: 'video' }), { id: 'k2', format: 'pov' })).toBe(true);
    expect(previewShown(plan({ available: false, status: 'ready', kind: 'video', url: '/x.mp4' }), { id: 'k2', format: 'pov' })).toBe(true);
    expect(previewShown(plan(), { id: 'k2', format: 'pov' })).toBe(true);
    expect(previewShown(plan({ status: 'ready' }), { id: 'k1', format: 'pov' })).toBe(false);
    expect(previewShown({ ...plan({ status: 'ready' }), mediaPolicy: 'strategy_only' }, { id: 'k2', format: 'pov' })).toBe(false);
  });
});

describe('previewUnavailable', () => {
  it('is true only when a preview is allowed and approved for a concept that can have one, and the server cannot make it', () => {
    expect(previewUnavailable(plan({ available: false }), { id: 'k2', format: 'pov' })).toBe(true);
    // The server can: the control is there instead.
    expect(previewUnavailable(plan(), { id: 'k2', format: 'pov' })).toBe(false);
    // Something exists or renders: the panel shows it.
    expect(previewUnavailable(plan({ available: false, status: 'rendering', kind: 'video' }), { id: 'k2', format: 'pov' })).toBe(false);
    expect(previewUnavailable(plan({ available: false, status: 'failed' }), { id: 'k2', format: 'pov' })).toBe(false);
    // Not the approved concept, not allowed, or a format with no preview: nothing was promised.
    expect(previewUnavailable(plan({ available: false }), { id: 'k1', format: 'pov' })).toBe(false);
    expect(previewUnavailable({ ...plan({ available: false }), mediaPolicy: 'strategy_only' }, { id: 'k2', format: 'pov' })).toBe(false);
    expect(previewUnavailable(plan({ available: false }), { id: 'k2', format: 'dance' })).toBe(false);
  });
});

describe('the voice label and the inputs row', () => {
  it('a cloned voice and a placeholder are labelled differently; no audio, no label', () => {
    expect(voiceLabel({ audioUrl: '/a.mp3', voice: 'cloned' })).toBe('Voice cloned from a sample given with consent.');
    expect(voiceLabel({ audioUrl: '/a.mp3', voice: 'placeholder' })).toBe('AI voice placeholder. The creator records the real one.');
    expect(voiceLabel({ audioUrl: null, voice: 'cloned' })).toBeNull();
    expect(voiceLabel({ audioUrl: '/a.mp3', voice: null })).toBeNull();
  });

  it('the inputs row names the product photo, and a voice sample only for a cloned voice', () => {
    const photo = '/api/media/product/zmeu-energy.jpg';
    expect(inputLines({ productPhotoUrl: photo, preview: preview() }, 'ZMEU Energy')).toEqual(['Product photo from ZMEU Energy.']);
    expect(inputLines({ productPhotoUrl: photo, preview: preview({ audioUrl: '/a.mp3', voice: 'placeholder' }) }, 'ZMEU Energy')).toEqual(['Product photo from ZMEU Energy.']);
    expect(inputLines({ productPhotoUrl: photo, preview: preview({ audioUrl: '/a.mp3', voice: 'cloned' }) }, 'ZMEU Energy')).toEqual([
      'Product photo from ZMEU Energy.',
      'Voice sample, given with consent.',
    ]);
    expect(inputLines({ productPhotoUrl: null, preview: preview() }, 'Brumela')).toEqual([]);
  });
});

describe('a talking preview', () => {
  const face = { url: '/api/media/person/tavo.jpg', kind: 'fictional' } as const;
  const talking = (over: Partial<ContentPreview> = {}) => preview({ status: 'ready', kind: 'video', url: '/k2.mp4', clipKind: 'talking', face: 'fictional', voice: 'cloned', ...over });

  it('a concept with the creator on camera has a preview only when the creator has a face reference', () => {
    expect(previewKindOf({ faceReference: null }, { format: 'day_in_life' })).toBeNull();
    expect(previewKindOf({}, { format: 'day_in_life' })).toBeNull();
    expect(previewKindOf({ faceReference: face }, { format: 'day_in_life' })).toBe('talking');
    expect(previewKindOf({ faceReference: face }, { format: 'pov' })).toBe('faceless');
    expect(previewOffered({ ...plan(), faceReference: face }, { id: 'k2', format: 'day_in_life' })).toBe(true);
    expect(previewOffered({ ...plan(), faceReference: null }, { id: 'k2', format: 'day_in_life' })).toBe(false);
    expect(previewShown({ ...plan(talking({ available: false })), faceReference: face }, { id: 'k2', format: 'day_in_life' })).toBe(true);
    expect(previewShown({ ...plan(talking({ available: false })), faceReference: null }, { id: 'k2', format: 'day_in_life' })).toBe(false);
  });

  it('the line under the label says what the face was made from, and claims the voice only for a consented clone', () => {
    expect(faceLabel(talking())).toBe('Fictional person. Generated face.');
    expect(faceLabel(talking({ face: 'consented' }))).toBe('Face and voice from samples given with consent.');
    expect(faceLabel(talking({ face: 'consented', voice: 'placeholder' }))).toBe('Face from a photo given with consent.');
    expect(faceLabel(preview({ status: 'ready', clipKind: 'faceless' }))).toBeNull();
    expect(faceLabel(talking({ face: null }))).toBeNull();
  });

  it('the voice is in the clip: it is labelled without a separate audio file', () => {
    expect(voiceLabel(talking())).toBe('Voice cloned from a sample given with consent.');
    expect(voiceLabel(talking({ voice: 'placeholder' }))).toBe('AI voice placeholder. The creator records the real one.');
    expect(voiceLabel(talking({ voice: null }))).toBeNull();
  });

  it('the inputs row adds the face reference with the same wording, only for a talking clip', () => {
    const photo = '/api/media/product/zmeu-energy.jpg';
    expect(inputItems({ productPhotoUrl: photo, faceReference: face, preview: preview() }, 'ZMEU Energy').map((item) => item.kind)).toEqual(['product']);
    expect(inputItems({ productPhotoUrl: photo, faceReference: face, preview: talking() }, 'ZMEU Energy')).toEqual([
      { kind: 'product', image: photo, line: 'Product photo from ZMEU Energy.' },
      { kind: 'face', image: face.url, line: 'Fictional person. Generated face.' },
      { kind: 'voice', image: null, line: 'Voice sample, given with consent.' },
    ]);
    // A consented face and a consented voice are one line, said once.
    expect(inputLines({ productPhotoUrl: photo, faceReference: { ...face, kind: 'consented' }, preview: talking({ face: 'consented' }) }, 'ZMEU Energy')).toEqual([
      'Product photo from ZMEU Energy.',
      'Face and voice from samples given with consent.',
    ]);
    expect(inputLines({ productPhotoUrl: null, faceReference: face, preview: talking({ voice: 'placeholder' }) }, 'Brumela')).toEqual(['Fictional person. Generated face.']);
  });
});

describe('the sound of a faceless clip', () => {
  it('names the voice, a generated bed and a supplied song excerpt, each only when it is there', () => {
    expect(soundLabels(preview({ audioUrl: '/mix.mp3', voice: 'cloned', bed: true }))).toEqual(['Voice cloned from a sample given with consent.', 'Background sound generated by AI.']);
    expect(soundLabels(preview({ audioUrl: '/bed.mp3', bed: true }))).toEqual(['Background sound generated by AI.']);
    expect(soundLabels(preview({ audioUrl: '/song.mp3', music: true }))).toEqual(['Song excerpt, supplied separately.']);
    expect(soundLabels(preview({ audioUrl: '/a.mp3', voice: 'placeholder' }))).toEqual(['AI voice placeholder. The creator records the real one.']);
    expect(soundLabels(preview())).toEqual([]);
  });
});
