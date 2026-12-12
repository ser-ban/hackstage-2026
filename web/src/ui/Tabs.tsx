import { useId, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';

export interface TabsProps {
  /** The active item's value. */
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string; count?: number }[];
  className?: string;
}

/** How the one indicator of Tabs, Segmented and the top-bar navigation moves: 260 ms, the stage easing. */
export const SLIDE = { type: 'tween', duration: 0.26, ease: [0.16, 1, 0.3, 1] } as const;
export const SLIDE_NONE = { duration: 0 } as const;

/** The strip only; the screen renders the panel for `value`. One violet underline slides between the tabs. */
export function Tabs({ value, onChange, items, className }: TabsProps) {
  const group = useId();
  const reduced = useReducedMotion();
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const i = items.findIndex((it) => it.value === value);
    if (i < 0 || items.length === 0) return;
    e.preventDefault();
    const next = items[(i + (e.key === 'ArrowRight' ? 1 : items.length - 1)) % items.length];
    onChange(next.value);
    const el = e.currentTarget.querySelector<HTMLElement>(`[data-tab="${CSS.escape(next.value)}"]`);
    el?.focus();
  };
  return (
    <div
      role="tablist"
      onKeyDown={onKeyDown}
      className={cn('flex min-h-10 flex-nowrap items-end gap-5 overflow-x-auto shadow-[inset_0_-1px_0_var(--rule-1)]', className)}
    >
      {items.map((it) => {
        const active = it.value === value;
        return (
          <button
            key={it.value}
            type="button"
            role="tab"
            data-tab={it.value}
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(it.value)}
            className={cn(
              'hit-44 hit-up group relative inline-flex h-10 min-w-8 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap text-[13px] font-[520] leading-[18px] transition-colors duration-press ease-stage',
              active ? 'text-fg-1' : 'text-fg-3 hover:text-fg-1',
            )}
          >
            {it.label}
            {it.count !== undefined ? (
              <span
                className={cn(
                  'figure inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] px-1 text-[11px] font-[560] leading-none transition-colors duration-press ease-stage',
                  active ? 'bg-tint-3 text-fg-1' : 'bg-tint-2 text-fg-3 group-hover:text-fg-2',
                )}
              >
                {it.count}
              </span>
            ) : null}
            {active ? (
              <motion.span
                layoutId={`tab-${group}`}
                aria-hidden="true"
                transition={reduced ? SLIDE_NONE : SLIDE}
                className="absolute inset-x-0 bottom-0 h-[2px] rounded-t-full bg-match"
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
