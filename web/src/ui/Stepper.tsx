import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/cn';
import { figureCh } from './CountUp';
import { Money } from './Money';
import { readEntry, showValue, type StepperRange } from './stepper-parse';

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
  const range: StepperRange = { unit, step: s, min: lo, max: hi };
  const hintId = useId();

  // The field holds text: the value with grouping at rest (3,500), whatever was entered while editing.
  // The text is never rewritten on focus, so the browser's selection survives and typing, pasting and
  // a programmatic fill all replace the amount instead of being appended to it.
  const [text, setText] = useState(() => showValue(value, unit));
  const [limited, setLimited] = useState<'min' | 'max' | null>(null);
  const focusedByPointer = useRef(false);
  useEffect(() => setText(showValue(value, unit)), [value, unit]);

  /** Moves by the buttons and the keys: always a valid value. */
  const moveTo = (n: number) => {
    const next = Math.min(hi, Math.max(lo, Math.round(n / s) * s));
    setLimited(null);
    setText(showValue(next, unit));
    if (next !== value) onChange(next);
  };

  /** Reads what the field holds. An entry that cannot be read restores the previous value. */
  const commitText = (entry: string) => {
    const read = readEntry(entry, range);
    if (read === null) {
      setLimited(null);
      setText(showValue(value, unit));
      return;
    }
    setLimited(read.limited);
    setText(showValue(read.value, unit));
    if (read.value !== value) onChange(read.value);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const moves: Record<string, number> = { ArrowUp: s, ArrowDown: -s, PageUp: 10 * s, PageDown: -10 * s };
    const d = moves[e.key];
    if (d !== undefined) {
      e.preventDefault();
      moveTo(value + d);
    } else if (e.key === 'Enter') {
      commitText(e.currentTarget.value);
    }
  };

  const anchored = eur && anchorCents !== undefined;
  const hint = anchored ? (value === anchorCents ? 'at anchor' : value < anchorCents ? 'below anchor' : 'above anchor') : null;
  // The track spans the anchor plus or minus half of it (at least four steps), so the tick sits in the middle.
  const reach = anchored ? Math.max(anchorCents / 2, 4 * s) : 1;
  const at = anchored ? Math.min(1, Math.max(0, (value - (anchorCents - reach)) / (2 * reach))) : 0;
  const btn = 'hit-44 press btn-ghost inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md';

  return (
    <div className={cn('inline-flex flex-col gap-1', disabled && 'text-fg-4', className)} data-invalid={invalid || undefined}>
      <div className="inline-flex items-center gap-2">
        <button type="button" aria-label={`Decrease ${label}`} disabled={disabled || value <= lo} onClick={() => moveTo(value - s)} className={btn}>
          <Minus aria-hidden="true" size={15} />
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
            aria-describedby={limited ? hintId : undefined}
            value={text}
            onChange={(e) => {
              setLimited(null);
              // Digits and the marks people write amounts with; anything else never enters the field.
              setText(e.target.value.replace(/[^\d\s.,€]/g, ''));
            }}
            onFocus={(e) => e.currentTarget.select()}
            onPointerDown={(e) => {
              focusedByPointer.current = document.activeElement !== e.currentTarget;
            }}
            onMouseUp={(e) => {
              // The click that gives focus keeps the whole amount selected; a second click places the caret.
              if (focusedByPointer.current) e.preventDefault();
              focusedByPointer.current = false;
            }}
            onBlur={(e) => commitText(e.currentTarget.value)}
            onKeyDown={onKeyDown}
            size={Math.max(2, text.length)}
            className={cn(
              'figure rounded-sm border bg-transparent px-0 text-center text-inherit outline-offset-2 transition-colors duration-press ease-stage',
              invalid ? 'border-state-no' : 'border-transparent hover:border-rule-2 hover:bg-tint-1 focus:border-rule-3',
            )}
            style={{ font: 'inherit', letterSpacing: 'inherit', width: `${Math.max(1.4, figureCh(text)) + 0.5}ch` }}
          />
        </span>
        <button type="button" aria-label={`Increase ${label}`} disabled={disabled || value >= hi} onClick={() => moveTo(value + s)} className={btn}>
          <Plus aria-hidden="true" size={15} />
        </button>
      </div>
      {anchored ? (
        <div aria-hidden="true" className="relative mt-1.5 h-8 w-full min-w-[180px] overflow-hidden">
          <span className="absolute inset-x-1 top-[3px] h-[2px] rounded-full bg-rule-2" />
          <span className="absolute top-0 h-2 w-px bg-fg-3" style={{ left: '50%' }} />
          <span className="absolute top-3 -translate-x-1/2 text-[11px] font-[480] leading-4 text-fg-3" style={{ left: '50%' }}>
            anchor
          </span>
          {/* The dot rides a full-width rail that is moved by a transform, so a step slides instead of jumping. */}
          <span className="absolute inset-x-1 top-0 h-2 transition-transform duration-move ease-stage" style={{ transform: `translateX(${at * 100}%)` }}>
            <span className="absolute left-0 top-0 h-2 w-2 -translate-x-1/2 rounded-full bg-fg-1" />
          </span>
        </div>
      ) : null}
      {hint ? <span className="text-[12px] font-[480] leading-4 text-fg-3">{hint}</span> : null}
      {limited ? (
        <span id={hintId} role="status" className="inline-flex items-baseline gap-1 text-label text-fg-2">
          {limited === 'max' ? (eur ? 'The highest amount here is' : 'The highest number here is') : eur ? 'The lowest amount here is' : 'The lowest number here is'}
          {eur ? <Money cents={limited === 'max' ? hi : lo} size="sm" tone="muted" className="text-label text-fg-2" /> : <span>{limited === 'max' ? hi : lo}</span>}
        </span>
      ) : null}
    </div>
  );
}
