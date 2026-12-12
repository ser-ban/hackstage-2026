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
  className?: string;
}

const sizes = { sm: 'text-figure-sm', md: 'text-figure-md', lg: 'text-figure-lg', xl: 'text-figure-xl' } as const;
// Inside Paper the --fg and --money variables are re-pointed to the doc set, so these classes stay legible there.
const tones = { plain: 'text-fg-1', gold: 'text-money', muted: 'text-fg-3' } as const;

/** Every euro amount on every screen. */
export function Money({ cents, size = 'md', tone = 'plain', negative = false, strike = false, className }: MoneyProps) {
  const abs = formatEur(Math.abs(cents));
  const text = negative ? `−${abs}` : formatEur(cents);
  return (
    <span
      data-money=""
      className={cn('figure whitespace-nowrap', sizes[size], tones[tone], strike && 'text-fg-3 line-through', className)}
    >
      {text}
    </span>
  );
}
