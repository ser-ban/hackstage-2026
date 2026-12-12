import { useMemo, type PointerEvent } from 'react';

/**
 * Pointer light for a card (docs/17-design-v2.md section 4). Spread the result on an element that
 * has the class `light-card`: it writes the pointer position into --px and --py, which the class
 * reads for its wash and lit edge. No state, no re-render.
 *
 *   const light = usePointerLight();
 *   <article className="light-card lift-2 rounded-md" {...light} />
 */
export function usePointerLight<T extends HTMLElement = HTMLElement>(): { onPointerMove: (event: PointerEvent<T>) => void } {
  return useMemo(() => {
    let frame = 0;
    return {
      onPointerMove(event: PointerEvent<T>) {
        if (event.pointerType === 'touch') return;
        const el = event.currentTarget;
        const { clientX, clientY } = event;
        if (frame) cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          frame = 0;
          const rect = el.getBoundingClientRect();
          el.style.setProperty('--px', `${Math.round(clientX - rect.left)}px`);
          el.style.setProperty('--py', `${Math.round(clientY - rect.top)}px`);
        });
      },
    };
  }, []);
}
