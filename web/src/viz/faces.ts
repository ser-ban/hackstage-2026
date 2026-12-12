// A trial, asked by Miriam on Sat 12 Dec (CLAUDE.md rule 9, docs/19-frontend-reference.md section 6):
// on level 3 of the Field a candidate of the example roster is drawn with a face instead of its
// monogram. Every face is of a person who does not exist; where they come from is written in
// faces/README.md. A profile of the index lane is a real account and never gets a face.
import type { CreatorCard } from '@shared/contracts';
import atlasUrl from './faces/faces.jpg';
import { hash32 } from './field-layout';

/** The one switch of the trial. Off: every circle is the profile's monogram again. */
export const FACES_ON = true;
/** The atlas: FACE_COUNT square pictures of FACE_CELL px, FACE_COLS to a row. */
export const FACE_COLS = 8;
export const FACE_CELL = 96;
export const FACE_COUNT = 64;
/** Profiles of the example roster that already have a portrait of their own (data/media/people) keep it. */
export const OWN_FACE: Readonly<Record<string, number>> = { 'tiktok:tavo': 0, 'tiktok:ada.solc': 1 };
const FIRST_SHARED = 2;

/**
 * The face of each candidate, by position in the list: a cell of the atlas, or -1 for the monogram.
 * Only the example roster gets one. A profile's face comes from its id, so it is the same in every
 * match; two candidates of one match never share a face (the later one in the server's order takes
 * the next free one), and past the number of faces the rest keep the monogram.
 */
export function assignFaces(candidates: readonly Pick<CreatorCard, 'id' | 'lane'>[]): Int16Array {
  const out = new Int16Array(candidates.length).fill(-1);
  if (!FACES_ON) return out;
  const used = new Uint8Array(FACE_COUNT);
  const seen = new Set<string>();
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    const own = OWN_FACE[c.id];
    if (c.lane !== 'roster' || own === undefined || seen.has(c.id)) continue;
    seen.add(c.id);
    out[i] = own;
    used[own] = 1;
  }
  const shared = FACE_COUNT - FIRST_SHARED;
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (c.lane !== 'roster' || out[i] >= 0 || seen.has(c.id)) continue;
    seen.add(c.id);
    const start = hash32(c.id) % shared;
    for (let step = 0; step < shared; step += 1) {
      const cell = FIRST_SHARED + ((start + step) % shared);
      if (used[cell] === 1) continue;
      used[cell] = 1;
      out[i] = cell;
      break;
    }
  }
  return out;
}

let atlas: HTMLImageElement | null = null;
let loaded = false;
const waiting = new Set<() => void>();

/** The atlas once it can be drawn, else null. */
export function facesAtlas(): HTMLImageElement | null {
  return loaded ? atlas : null;
}

/**
 * Starts loading the faces, once. `onReady` is called when they arrive; if they are already there,
 * or the trial is off, it is not called. Returns a function that withdraws the callback.
 */
export function loadFaces(onReady: () => void): () => void {
  if (!FACES_ON || loaded || typeof Image === 'undefined') return () => undefined;
  waiting.add(onReady);
  if (!atlas) {
    const img = new Image();
    atlas = img;
    img.decoding = 'async';
    img.onload = () => {
      loaded = true;
      const callbacks = Array.from(waiting);
      waiting.clear();
      for (const cb of callbacks) {
        try {
          cb();
        } catch {
          /* a renderer that failed falls back on its own */
        }
      }
    };
    // If the picture cannot be loaded the circles stay monograms.
    img.onerror = () => waiting.clear();
    img.src = atlasUrl;
  }
  return () => {
    waiting.delete(onReady);
  };
}
