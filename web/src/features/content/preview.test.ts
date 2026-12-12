import { describe, expect, it } from 'vitest';
import { previewOffered, PREVIEW_AVAILABLE } from './preview';

describe('previewOffered', () => {
  const allowed = { mediaPolicy: 'preview_allowed', approvedConceptId: 'k2' } as const;

  it('needs the manager switch, the approved concept and a faceless format, all three', () => {
    expect(previewOffered(allowed, { id: 'k2', previewable: true }, true)).toBe(true);
    expect(previewOffered(allowed, { id: 'k2', previewable: false }, true)).toBe(false);
    expect(previewOffered(allowed, { id: 'k1', previewable: true }, true)).toBe(false);
    expect(previewOffered({ ...allowed, mediaPolicy: 'strategy_only' }, { id: 'k2', previewable: true }, true)).toBe(false);
    expect(previewOffered({ ...allowed, approvedConceptId: null }, { id: 'k2', previewable: true }, true)).toBe(false);
  });

  it('is never offered while layer 2 is not built', () => {
    expect(PREVIEW_AVAILABLE).toBe(false);
    expect(previewOffered(allowed, { id: 'k2', previewable: true })).toBe(false);
  });
});
