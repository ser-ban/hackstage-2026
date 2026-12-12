import { formatEur } from '@shared/format';
import { cn } from '@/lib/cn';

export interface MoneyProps {
  /** Integer euro cents, as on the wire. */
  cents: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'plain' | 'gold' | 'muted';
  /** Prefix a true minus (withholding, commission). */
  negative?: boolean;
  /** A superseded amount after a counter. */
  strike?: boolean;
  /** No longer used: money does not animate. Kept so callers compile. */
  countUp?: boolean;
  /** No longer used. */
  countFrom?: number;
  className?: string;
}

const sizes = { sm: 'text-figure-sm', md: 'text-figure-md', lg: 'text-figure-lg', xl: 'text-figure-xl' } as const;
// Inside Paper the --fg and --money variables are re-pointed to the doc set, so these classes stay legible there.
const tones = { plain: 'text-fg-1', gold: 'text-money', muted: 'text-fg-3' } as const;

const written = (cents: number, negative: boolean) => (negative ? `−${formatEur(Math.abs(cents))}` : formatEur(cents));

/**
 * Every euro amount on every screen. Money never animates (docs/07-design.md, "Motion"): a new
 * value is simply there. `countUp` and `countFrom` are still accepted so callers need no change;
 * they do nothing.
 */
export function Money({ cents, size = 'md', tone = 'plain', negative = false, strike = false, className }: MoneyProps) {
  return (
    <span data-money="" className={cn('figure relative inline-block whitespace-nowrap', sizes[size], tones[tone], strike && 'text-fg-3 line-through', className)}>
      {written(cents, negative)}
    </span>
  );
}
