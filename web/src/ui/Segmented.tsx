import { useId, type KeyboardEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { SLIDE, SLIDE_NONE } from './Tabs';

export interface SegmentedProps<T extends string = string> {
  /** The chosen item's value. */
  value: T;
  onChange: (value: T) => void;
  items: { value: T; label: string; icon?: ReactNode }[];
  /** Required accessible name of the group. */
  label: string;
  /** 28 px or 32 px high. */
  size?: 'sm' | 'md';
  className?: string;
}

/** A choice between a few options, in one track with a thumb that slides to the chosen one. */
export function Segmented<T extends string = string>({ value, onChange, items, label, size = 'sm', className }: SegmentedProps<T>) {
  const group = useId();
  const reduced = useReducedMotion();
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (step === 0 || items.length === 0) return;
    const i = items.findIndex((it) => it.value === value);
    if (i < 0) return;
    e.preventDefault();
    const next = items[(i + step + items.length) % items.length];
    onChange(next.value);
    e.currentTarget.querySelector<HTMLElement>(`[data-seg="${CSS.escape(next.value)}"]`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className={cn('seg-track inline-flex shrink-0 items-center gap-0.5 rounded-md p-0.5', className)}>
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="radio"
            data-seg={it.value}
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(it.value)}
            className={cn(
              'press relative inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-none text-[11px] font-[750] uppercase leading-4 tracking-[0.1em]',
              size === 'md' ? 'h-7 px-3' : 'h-6 px-2.5',
              active ? 'text-fg-1' : 'text-fg-3 hover:text-fg-1',
            )}
          >
            {active ? (
              <motion.span layoutId={`seg-${group}`} aria-hidden="true" transition={reduced ? SLIDE_NONE : SLIDE} className="seg-thumb absolute inset-0" />
            ) : null}
            {it.icon ? <span className="relative inline-flex h-3.5 w-3.5 items-center justify-center [&>svg]:h-3.5 [&>svg]:w-3.5">{it.icon}</span> : null}
            <span className="relative">{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
