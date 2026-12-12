import { useEffect, useState, type KeyboardEvent } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface StepperProps {
  /** Integer cents when `unit` is `eur`; a plain integer when `count`. */
  value: number;
  /** Always a valid, clamped, snapped value. */
  onChange: (value: number) => void;
  unit?: 'eur' | 'count';
  /** Default 5 000 (cents) for `eur`, 1 for `count`. */
  step?: number;
  /** Defaults 5 000 and 10 000 000 (cents) for `eur`; 1 and 3 for `count`. */
  min?: number;
  max?: number;
  /** `eur` only: shows a neutral "at anchor", "below anchor" or "above anchor" hint. */
  anchorCents?: number;
  /** Required accessible name. */
  label: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
}

/** A number moved in fixed steps: the price in 50 EUR steps, or the quantity 1 to 3. */
export function Stepper({ value, onChange, unit = 'eur', step, min, max, anchorCents, label, disabled = false, invalid = false, className }: StepperProps) {
  const eur = unit === 'eur';
  const s = step ?? (eur ? 5_000 : 1);
  const lo = min ?? (eur ? 5_000 : 1);
  const hi = max ?? (eur ? 10_000_000 : 3);
  const scale = eur ? 100 : 1;

  const fix = (n: number) => {
    if (!Number.isFinite(n)) return Math.min(hi, Math.max(lo, value));
    const snapped = Math.round(n / s) * s;
    return Math.min(hi, Math.max(lo, snapped));
  };
  const shown = (n: number) => String(Math.round(n / scale));

  const [draft, setDraft] = useState(shown(value));
  const [focused, setFocused] = useState(false);
  // Grouped at rest (3,500), plain digits while typing.
  const display = focused || draft === '' ? draft : Number(draft).toLocaleString('en-GB');
  useEffect(() => setDraft(shown(value)), [value]);

  const commit = (n: number) => {
    const next = fix(n);
    setDraft(shown(next));
    if (next !== value) onChange(next);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const moves: Record<string, number> = { ArrowUp: s, ArrowDown: -s, PageUp: 10 * s, PageDown: -10 * s };
    const d = moves[e.key];
    if (d !== undefined) {
      e.preventDefault();
      commit(value + d);
    } else if (e.key === 'Enter') {
      commit(Number(draft.replace(/[^\d]/g, '')) * scale);
    }
  };

  const anchored = eur && anchorCents !== undefined;
  const hint = anchored ? (value === anchorCents ? 'at anchor' : value < anchorCents ? 'below anchor' : 'above anchor') : null;
  // The track spans the anchor plus or minus half of it (at least four steps), so the tick sits in the middle.
  const reach = anchored ? Math.max(anchorCents / 2, 4 * s) : 1;
  const at = anchored ? Math.min(1, Math.max(0, (value - (anchorCents - reach)) / (2 * reach))) : 0;
  const btn =
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-rule-3 text-fg-1 hover:bg-surface-2 disabled:border-transparent disabled:bg-surface-3 disabled:text-fg-4';

  return (
    <div className={cn('inline-flex flex-col gap-1', disabled && 'text-fg-4', className)} data-invalid={invalid || undefined}>
      <div className="inline-flex items-center gap-3">
        <button type="button" aria-label={`Decrease ${label}`} disabled={disabled || value <= lo} onClick={() => commit(value - s)} className={btn}>
          <Minus aria-hidden="true" size={18} />
        </button>
        <span className={cn('figure inline-flex items-baseline', disabled ? 'text-fg-4' : 'text-fg-1', eur ? 'text-figure-lg' : 'text-figure-md')}>
          {eur ? <span aria-hidden="true">{'€'}</span> : null}
          <input
            aria-label={label}
            aria-invalid={invalid || undefined}
            role="spinbutton"
            aria-valuenow={value}
            aria-valuemin={lo}
            aria-valuemax={hi}
            inputMode="numeric"
            disabled={disabled}
            value={display}
            onChange={(e) => setDraft(e.target.value.replace(/[^\d]/g, ''))}
            onFocus={() => setFocused(true)}
            onBlur={() => {
              setFocused(false);
              commit(draft === '' ? value : Number(draft) * scale);
            }}
            onKeyDown={onKeyDown}
            size={Math.max(2, display.length)}
            className={cn(
              'figure rounded-sm border bg-transparent px-0 text-center text-inherit outline-offset-2',
              invalid ? 'border-state-no' : 'border-transparent hover:border-rule-3 focus:border-rule-3',
            )}
            style={{ font: 'inherit', letterSpacing: 'inherit', width: `${Math.max(2, display.length) + 0.6}ch` }}
          />
        </span>
        <button type="button" aria-label={`Increase ${label}`} disabled={disabled || value >= hi} onClick={() => commit(value + s)} className={btn}>
          <Plus aria-hidden="true" size={18} />
        </button>
      </div>
      {anchored ? (
        <div aria-hidden="true" className="relative mt-1 h-9 w-full min-w-[200px]">
          <span className="absolute inset-x-0 top-1 h-px bg-rule-2" />
          <span className="absolute top-0 h-2 w-px bg-fg-3" style={{ left: '50%' }} />
          <span className="absolute top-3 -translate-x-1/2 text-label text-fg-3" style={{ left: '50%' }}>
            anchor
          </span>
          <span className="absolute top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-fg-1" style={{ left: `${at * 100}%` }} />
        </div>
      ) : null}
      {hint ? <span className="text-label text-fg-3">{hint}</span> : null}
    </div>
  );
}
