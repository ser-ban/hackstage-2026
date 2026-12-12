import { useEffect, useRef, useState, type RefObject } from 'react';
import { revealMode } from './logic';

/**
 * `rest`: the block is whole and visible, as the stylesheet draws it. `in`: it has just reached
 * the viewport and its entrance plays, once. A block is never hidden to wait for its entrance: if
 * the observer never fires (no IntersectionObserver, a page captured without scrolling, reduced
 * motion) everything stays at `rest`, fully drawn.
 */
export type RevealState = 'rest' | 'in';

/**
 * Tells a block when it first meets the viewport, so its contents can settle in once
 * (docs/07-design.md section 8: an entrance, never a scroll-driven effect). The entrance starts
 * as the block's top edge comes over the window's lower edge, before anything of it has been
 * read. A block first seen well inside the window stays at rest (see `revealMode`).
 */
export function useReveal<T extends Element>(): { ref: RefObject<T>; state: RevealState } {
  const ref = useRef<T>(null);
  const [state, setState] = useState<RevealState>('rest');

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.disconnect();
          const height = entry.rootBounds?.height ?? window.innerHeight;
          if (revealMode(entry.boundingClientRect.top, height) === 'in') setState('in');
        }
      },
      { threshold: 0 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, state };
}
