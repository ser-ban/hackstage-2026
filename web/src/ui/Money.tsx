import { useState } from 'react';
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

/** Every euro amount on every screen. A new value cross-fades in; digits never roll or count up. */
export function Money({ cents, size = 'md', tone = 'plain', negative = false, strike = false, className }: MoneyProps) {
  const text = negative ? `−${formatEur(Math.abs(cents))}` : formatEur(cents);

  // The value on screen, and the one it replaced while that one fades out.
  const [shown, setShown] = useState(text);
  const [leaving, setLeaving] = useState<string | null>(null);
  if (shown !== text) {
    setLeaving(shown);
    setShown(text);
  }

  return (
    <span
      data-money=""
      className={cn('figure relative inline-block whitespace-nowrap', sizes[size], tones[tone], strike && 'text-fg-3 line-through', className)}
    >
      {leaving !== null ? (
        <span aria-hidden="true" className="anim-fade-out pointer-events-none absolute inset-0" style={{ textAlign: 'inherit' }} onAnimationEnd={() => setLeaving(null)}>
          {leaving}
        </span>
      ) : null}
      <span key={text} className={leaving !== null ? 'anim-fade-in' : undefined}>
        {text}
      </span>
    </span>
  );
}
