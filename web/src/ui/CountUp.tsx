import { useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion } from 'framer-motion';
import { formatCount } from '@shared/format';
import { cn } from '@/lib/cn';

const EASE = [0.16, 1, 0.3, 1] as const;

/** Roughly how many `ch` a written number takes in the figure style: digits are one, separators about half. */
export function figureCh(text: string): number {
  let ch = 0;
  for (const c of text) ch += c === ',' || c === '.' || c === ' ' ? 0.5 : 1;
  return ch;
}

/**
 * The number on screen while it tweens to `target`. Whole numbers only. Starts at `from` when
 * given (a count that runs when the page opens), otherwise at the target. Instant under reduced motion.
 */
export function useCountUp(target: number, options: { from?: number; durationMs?: number; delayMs?: number } = {}): number {
  const { from, durationMs = 600, delayMs = 0 } = options;
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? target : (from ?? target));
  const current = useRef(shown);
  useEffect(() => {
    const start = current.current;
    if (start === target) return;
    if (reduced) {
      current.current = target;
      setShown(target);
      return;
    }
    const controls = animate(start, target, {
      duration: durationMs / 1000,
      delay: delayMs / 1000,
      ease: EASE,
      onUpdate: (value) => {
        const whole = Math.round(value);
        if (whole !== current.current) {
          current.current = whole;
          setShown(whole);
        }
      },
    });
    return () => controls.stop();
  }, [target, reduced, durationMs, delayMs]);
  return shown;
}

export interface CountUpProps {
  /** The number to show. A change tweens from the number on screen. */
  value: number;
  /** Count from this number when the component mounts. Absent: the first value appears as it is. */
  from?: number;
  /** How the whole number is written. Default: grouped, "2,940". */
  format?: (value: number) => string;
  durationMs?: number;
  delayMs?: number;
  /** Which side stays put while the digits change. Absent: follows the text alignment around it. */
  align?: 'left' | 'right';
  className?: string;
}

/** A number that counts to its value in 600 ms. Its box is as wide as the final text, so neighbours do not move. */
export function CountUp({ value, from, format = formatCount, durationMs, delayMs, align, className }: CountUpProps) {
  const shown = useCountUp(value, { from, durationMs, delayMs });
  const final = format(value);
  return (
    <span className={cn('figure inline-block whitespace-nowrap', align === 'right' && 'text-right', align === 'left' && 'text-left', className)} style={{ minWidth: `${figureCh(final)}ch` }}>
      <span aria-hidden="true">{format(shown)}</span>
      <span className="sr-only">{final}</span>
    </span>
  );
}
