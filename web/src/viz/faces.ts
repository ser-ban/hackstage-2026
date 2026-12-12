// The trial with faces, as the Field uses it (level 3): which face each candidate's circle shows,
// and the picture that holds them. The faces and the table "profile -> face" are the product's own
// (web/src/ui/faces), so a circle in the Field and the avatar on a card show the same person.
import type { CreatorCard } from '@shared/contracts';
import { FACES_ON, faceCell, facesUrl } from '@/ui';

export { FACE_CELL, FACE_COLS } from '@/ui';

/**
 * The face of each candidate, by position in the list: a cell of the atlas, or -1 for the monogram.
 * Only a profile of the example roster can have one. A profile of the index lane is a real account
 * and never does, whatever its id.
 */
export function assignFaces(candidates: readonly Pick<CreatorCard, 'id' | 'lane'>[]): Int16Array {
  const out = new Int16Array(candidates.length).fill(-1);
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (c.lane === 'roster') out[i] = faceCell(c.id);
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
    const ready = () => {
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
    // Decoded before it is first drawn, so a circle is never the frame that waits for the picture.
    img.onload = () => {
      if (typeof img.decode === 'function') img.decode().then(ready, ready);
      else ready();
    };
    // If the picture cannot be loaded the circles stay monograms.
    img.onerror = () => waiting.clear();
    img.src = facesUrl;
  }
  return () => {
    waiting.delete(onReady);
  };
}
