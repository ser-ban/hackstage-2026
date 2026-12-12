import { useState } from 'react';
import { formatEur } from '@shared/format';
import { cn } from '@/lib/cn';
import { figureCh, useCountUp } from './CountUp';

export interface MoneyProps {
  /** Integer euro cents, as on the wire. */
  cents: number;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'plain' | 'gold' | 'muted';
  /** Prefix a true minus (withholding, commission). */
  negative?: boolean;
  /** A superseded amount after a counter. */
  strike?: boolean;
  /** A changed amount counts to its new value in whole euros (600 ms) instead of cross-fading. */
  countUp?: boolean;
  /** With `countUp`: count from this many cents when the amount first appears. */
  countFrom?: number;
  className?: string;
}

const sizes = { sm: 'text-figure-sm', md: 'text-figure-md', lg: 'text-figure-lg', xl: 'text-figure-xl' } as const;
// Inside Paper the --fg and --money variables are re-pointed to the doc set, so these classes stay legible there.
const tones = { plain: 'text-fg-1', gold: 'text-money', muted: 'text-fg-3' } as const;

const written = (cents: number, negative: boolean) => (negative ? `−${formatEur(Math.abs(cents))}` : formatEur(cents));

/** Every euro amount on every screen. A new value cross-fades in, or counts when `countUp` is set. */
export function Money({ cents, size = 'md', tone = 'plain', negative = false, strike = false, countUp = false, countFrom, className }: MoneyProps) {
  const cls = cn('figure relative inline-block whitespace-nowrap', sizes[size], tones[tone], strike && 'text-fg-3 line-through', className);
  if (countUp) return <CountingMoney cents={cents} from={countFrom} negative={negative} className={cls} />;
  return <FadingMoney text={written(cents, negative)} className={cls} />;
}

function FadingMoney({ text, className }: { text: string; className: string }) {
  // The value on screen, and the one it replaced while that one fades out.
  const [shown, setShown] = useState(text);
  const [leaving, setLeaving] = useState<string | null>(null);
  if (shown !== text) {
    setLeaving(shown);
    setShown(text);
  }
  return (
    <span data-money="" className={className}>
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

function CountingMoney({ cents, from, negative, className }: { cents: number; from?: number; negative: boolean; className: string }) {
  // The tween runs in whole euros; the amount at rest is the exact one, cents included.
  const euros = useCountUp(Math.round(cents / 100), { from: from === undefined ? undefined : Math.round(from / 100) });
  const final = written(cents, negative);
  const moving = euros !== Math.round(cents / 100);
  return (
    <span data-money="" className={className} style={{ minWidth: `${figureCh(final)}ch` }}>
      <span aria-hidden="true">{moving ? written(euros * 100, negative) : final}</span>
      <span className="sr-only">{final}</span>
    </span>
  );
}
