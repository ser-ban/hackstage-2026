import { describe, expect, it } from 'vitest';
import type { ContentPreview } from '@shared/contracts';
import { previewOffered, previewShown } from './preview';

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
