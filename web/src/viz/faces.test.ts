import { describe, expect, it } from 'vitest';
import { faceCell } from '@/ui';
import { assignFaces } from './faces';

type Lane = 'roster' | 'index';
const cand = (id: string, lane: Lane = 'roster') => ({ id, lane });

describe('faces in the Field (trial, CLAUDE.md rule 9)', () => {
  it('never gives a face to a profile of the index lane: a real account keeps its monogram', () => {
    // Even when the id is one the table knows, a card that came in the index lane gets none.
    const faces = assignFaces([cand('tiktok:tavo', 'index'), cand('instagram:real.account', 'index')]);
    expect(Array.from(faces)).toEqual([-1, -1]);
  });

  it('shows a roster profile the same face its avatar shows everywhere else', () => {
    const faces = assignFaces([cand('tiktok:tavo'), cand('tiktok:ada.solc')]);
    expect(faces[0]).toBe(faceCell('tiktok:tavo'));
    expect(faces[1]).toBe(faceCell('tiktok:ada.solc'));
    expect(faces[0]).toBeGreaterThanOrEqual(0);
    expect(faces[0]).not.toBe(faces[1]);
  });

  it('leaves a profile the table does not know with its monogram', () => {
    expect(Array.from(assignFaces([cand('tiktok:not.in.the.roster'), cand('team:serban')]))).toEqual([-1, -1]);
  });
});
