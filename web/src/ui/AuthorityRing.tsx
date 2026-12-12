import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';

export interface AuthorityRingProps {
  /** The profile's Authority score, 0 to 100, exactly as the data gives it. Shown, never worked out here. */
  value: number;
  /** 28 px (cards, rows), 40 px, or 56 px (a profile). */
  size?: 'sm' | 'md' | 'lg';
  /** The word "Authority" beside the ring (`side`) or under it (`under`), for a place with room. */
  caption?: 'side' | 'under';
  /** One line that says what the score means, shown as the ring's tooltip. Absent: the tooltip is the ring's name. */
  hint?: string;
  className?: string;
}

const NAME = 'Authority';
const sizes = {
  sm: { px: 28, stroke: 2.5, text: 'text-[11px] font-[620]' },
  md: { px: 40, stroke: 3, text: 'text-[14px] font-[620]' },
  lg: { px: 56, stroke: 3.5, text: 'text-[20px] font-[600]' },
} as const;

/**
 * A profile's Authority score as a small ring: the number and the arc in neutral ink. The accent is
 * kept for a fit, a choice and money (docs/07-design.md, the Accent rule), and a card already
 * carries those, so the score is white. The arc fills once when the ring appears, in `dur-long`
 * (the ceiling of section 8), and stands still under reduced motion.
 */
export function AuthorityRing({ value, size = 'sm', caption, hint, className }: AuthorityRingProps) {
  const { px, stroke, text } = sizes[size];
  const shown = Math.round(Math.min(100, Math.max(0, value)));
  const reduced = useReducedMotion();
  // The arc starts empty and takes its length on the next frame, so the transition draws it once.
  const [drawn, setDrawn] = useState(Boolean(reduced));
  useEffect(() => {
    const frame = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const r = (px - stroke) / 2;
  const label = `${NAME} ${shown} of 100`;
  return (
    <span
      role="img"
      aria-label={label}
      title={hint ?? label}
      data-authority={shown}
      className={cn('inline-flex shrink-0 items-center', caption === 'under' ? 'flex-col gap-0.5' : 'gap-2', className)}
    >
      <span aria-hidden="true" className="relative inline-flex shrink-0 items-center justify-center" style={{ width: px, height: px }}>
        <svg width={px} height={px} viewBox={`0 0 ${px} ${px}`} fill="none" className="absolute inset-0 -rotate-90">
          <circle cx={px / 2} cy={px / 2} r={r} stroke="var(--rule-2)" strokeWidth={stroke} />
          {shown > 0 ? (
            <circle
              cx={px / 2}
              cy={px / 2}
              r={r}
              pathLength={100}
              stroke="var(--fg-1)"
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray="100 100"
              strokeDashoffset={drawn ? 100 - shown : 100}
              style={reduced ? undefined : { transition: 'stroke-dashoffset var(--dur-long) var(--ease)' }}
            />
          ) : null}
        </svg>
        <span className={cn('figure relative leading-none text-fg-1', text)}>{shown}</span>
      </span>
      {caption ? (
        <span aria-hidden="true" className="text-micro text-fg-3">
          {NAME}
        </span>
      ) : null}
    </span>
  );
}
