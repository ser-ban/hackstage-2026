import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

export interface MeterProps {
  /** How much is filled, from 0 to `max`. */
  value: number;
  max?: number;
  /** `neutral` ink, `match` (a fit) and `money` (a budget in use) the accent. */
  tone?: 'neutral' | 'match' | 'money';
  /** 4 px or 6 px high. */
  size?: 'sm' | 'md';
  /** Required accessible name: what the bar measures. */
  label: string;
  /** How assistive technology reads the value, e.g. "€2,800 of €4,000". */
  valueText?: string;
  className?: string;
}

const fills = { neutral: 'bg-fg-1', match: 'bg-match', money: 'bg-money' } as const;

/** A bar with a fill. The fill grows from the left when it appears and slides when the value changes. */
export function Meter({ value, max = 1, tone = 'neutral', size = 'sm', label, valueText, className }: MeterProps) {
  const part = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, value))}
      aria-valuetext={valueText}
      className={cn('meter w-full', size === 'md' && 'h-1.5', className)}
    >
      <span className={cn('meter-fill', fills[tone])} style={{ '--meter': part } as CSSProperties} />
    </span>
  );
}
