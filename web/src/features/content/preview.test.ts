import { describe, expect, it } from 'vitest';
import type { ContentPreview } from '@shared/contracts';
import { inputLines, previewOffered, previewShown, voiceLabel } from './preview';

const preview = (over: Partial<ContentPreview> = {}): ContentPreview => ({ status: 'none', kind: null, url: null, posterUrl: null, saved: false, available: true, audioUrl: null, voice: null, ...over });
const plan = (over: Partial<ContentPreview> = {}) => ({ mediaPolicy: 'preview_allowed', approvedConceptId: 'k2', preview: preview(over) }) as const;

describe('previewOffered', () => {
  it('needs the manager switch, the approved concept, a faceless format and a server that can do it', () => {
    expect(previewOffered(plan(), { id: 'k2', previewable: true })).toBe(true);
    expect(previewOffered(plan(), { id: 'k2', previewable: false })).toBe(false);
    expect(previewOffered(plan(), { id: 'k1', previewable: true })).toBe(false);
    expect(previewOffered(plan({ available: false }), { id: 'k2', previewable: true })).toBe(false);
    expect(previewOffered({ ...plan(), mediaPolicy: 'strategy_only' }, { id: 'k2', previewable: true })).toBe(false);
    expect(previewOffered({ ...plan(), approvedConceptId: null }, { id: 'k2', previewable: true })).toBe(false);
  });
});

describe('previewShown', () => {
  it('shows a running or finished preview even when a new one cannot be started', () => {
    expect(previewShown(plan({ available: false }), { id: 'k2', previewable: true })).toBe(false);
    expect(previewShown(plan({ available: false, status: 'rendering', kind: 'video' }), { id: 'k2', previewable: true })).toBe(true);
    expect(previewShown(plan({ available: false, status: 'ready', kind: 'video', url: '/x.mp4' }), { id: 'k2', previewable: true })).toBe(true);
    expect(previewShown(plan(), { id: 'k2', previewable: true })).toBe(true);
    expect(previewShown(plan({ status: 'ready' }), { id: 'k1', previewable: true })).toBe(false);
    expect(previewShown({ ...plan({ status: 'ready' }), mediaPolicy: 'strategy_only' }, { id: 'k2', previewable: true })).toBe(false);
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
    expect(inputLines({ productPhotoUrl: photo, preview: preview() }, 'ZMEU Energy', 'TAVO')).toEqual(['Product photo from ZMEU Energy.']);
    expect(inputLines({ productPhotoUrl: photo, preview: preview({ audioUrl: '/a.mp3', voice: 'placeholder' }) }, 'ZMEU Energy', 'TAVO')).toEqual(['Product photo from ZMEU Energy.']);
    expect(inputLines({ productPhotoUrl: photo, preview: preview({ audioUrl: '/a.mp3', voice: 'cloned' }) }, 'ZMEU Energy', 'TAVO')).toEqual([
      'Product photo from ZMEU Energy.',
      'Voice sample from TAVO, given with consent.',
    ]);
    expect(inputLines({ productPhotoUrl: null, preview: preview() }, 'Brumela', 'Veda')).toEqual([]);
  });
});
