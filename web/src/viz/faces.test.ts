import { describe, expect, it } from 'vitest';
import { assignFaces, FACE_COUNT, OWN_FACE } from './faces';

type Lane = 'roster' | 'index';
const cand = (id: string, lane: Lane = 'roster') => ({ id, lane });
const roster = (n: number) => Array.from({ length: n }, (_, i) => cand(`tiktok:h${i}`));

describe('faces in the Field (trial, CLAUDE.md rule 9)', () => {
  it('never gives a face to a profile of the index lane: a real account keeps its monogram', () => {
    const list = [cand('tiktok:a'), cand('instagram:real.account', 'index'), cand('tiktok:b'), cand('tiktok:tavo', 'index')];
    const faces = assignFaces(list);
    expect(faces[1]).toBe(-1);
    expect(faces[3]).toBe(-1); // even an id that has a portrait of its own, if it came in the index lane
    expect(faces[0]).toBeGreaterThanOrEqual(0);
    expect(faces[2]).toBeGreaterThanOrEqual(0);
  });

  it('gives no two candidates of one match the same face', () => {
    const faces = Array.from(assignFaces(roster(40)));
    expect(faces.every((f) => f >= 0 && f < FACE_COUNT)).toBe(true);
    expect(new Set(faces).size).toBe(40);
  });

  it('is stable: the same list gives the same faces, and a profile alone always gets the same one', () => {
    expect(Array.from(assignFaces(roster(24)))).toEqual(Array.from(assignFaces(roster(24))));
    expect(assignFaces([cand('tiktok:h7')])[0]).toBe(assignFaces([cand('tiktok:h7'), cand('tiktok:zz')])[0]);
  });

  it('keeps the portrait a profile already has, and keeps it for that profile only', () => {
    const list = [cand('tiktok:h1'), cand('tiktok:ada.solc'), cand('tiktok:tavo'), ...roster(30)];
    const faces = Array.from(assignFaces(list));
    expect(faces[1]).toBe(OWN_FACE['tiktok:ada.solc']);
    expect(faces[2]).toBe(OWN_FACE['tiktok:tavo']);
    const own = new Set(Object.values(OWN_FACE));
    faces.forEach((f, i) => {
      if (i !== 1 && i !== 2) expect(own.has(f)).toBe(false);
    });
  });

  it('runs out gracefully: past the number of faces the rest keep the monogram', () => {
    const faces = Array.from(assignFaces(roster(FACE_COUNT + 6)));
    const shared = FACE_COUNT - Object.keys(OWN_FACE).length;
    expect(faces.filter((f) => f >= 0).length).toBe(shared);
    expect(faces.filter((f) => f === -1).length).toBe(6 + Object.keys(OWN_FACE).length);
  });
});
