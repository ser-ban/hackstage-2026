import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { animate } from 'framer-motion';
import { cn } from '@/lib/cn';

export interface FlyInProps {
  /** Viewport centre and diameter of the starting point. Absent: the standard entrance. */
  origin?: { x: number; y: number; size: number };
  /** For staggering by rank. */
  delayMs?: number;
  /** Called once when the child is at rest. */
  onArrive?: () => void;
  children?: ReactNode;
  className?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const;

/** Moves its child from a point in the viewport to the child's own layout position. Transform only. */
export function FlyIn({ origin, delayMs = 0, onArrive, children, className }: FlyInProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const arrived = useRef(false);
  const onArriveRef = useRef(onArrive);
  onArriveRef.current = onArrive;
  // The origin is read once, at mount: the flight is a one-off entrance.
  const start = useRef(origin);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;
    const done = () => {
      if (cancelled) return;
      el.style.zIndex = '';
      if (!arrived.current) {
        arrived.current = true;
        onArriveRef.current?.();
      }
    };
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const from = start.current;
    const rect = el.getBoundingClientRect();
    const delay = Math.max(0, delayMs) / 1000;

    let controls: { stop: () => void; then: (cb: () => void) => unknown };
    if (from && !reduced && rect.width > 0) {
      const dx = from.x - (rect.left + rect.width / 2);
      const dy = from.y - (rect.top + rect.height / 2);
      const scale = from.size > 0 ? from.size / rect.width : 1;
      el.style.zIndex = 'var(--layer-fly)';
      // Start at the origin from the first paint, also while a stagger delay runs.
      el.style.transform = `translateX(${dx}px) translateY(${dy}px) scale(${scale})`;
      controls = animate(el, { x: [dx, 0], y: [dy, 0], scale: [scale, 1] }, { duration: 0.9, ease: EASE, delay });
    } else {
      el.style.opacity = '0';
      controls = animate(el, { opacity: [0, 1], y: reduced ? [0, 0] : [8, 0] }, { duration: reduced ? 0.15 : 0.4, ease: EASE, delay });
    }
    controls.then(done);
    return () => {
      cancelled = true;
      controls.stop();
      el.style.opacity = '';
      el.style.transform = '';
      el.style.zIndex = '';
    };
  }, [delayMs]);

  return (
    <span ref={ref} className={cn('relative inline-flex will-change-transform', className)}>
      {children}
    </span>
  );
}
