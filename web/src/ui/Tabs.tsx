import { useEffect, useId, useRef, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';

export interface TabsProps {
  /** The active item's value. */
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string; count?: number }[];
  /** A count that changes while the strip is on screen pops (an offer arrived in another tab). */
  popCounts?: boolean;
  className?: string;
}

/** How the one indicator of Tabs, Segmented and the top navigation moves: dur-panel (320 ms), the one curve. */
export const SLIDE = { type: 'tween', duration: 0.32, ease: [0.16, 1, 0.3, 1] } as const;
export const SLIDE_NONE = { duration: 0 } as const;

/** The strip only; the screen renders the panel for `value`. One accent underline slides between the tabs. */
export function Tabs({ value, onChange, items, popCounts = false, className }: TabsProps) {
  const group = useId();
  const reduced = useReducedMotion();
  // True once the strip has been on screen: a count that appears after that is a change too.
  const shown = useRef(false);
  useEffect(() => {
    shown.current = true;
  }, []);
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
            {it.count !== undefined ? <TabCount count={it.count} active={active} pop={popCounts} late={shown.current} /> : null}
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

function TabCount({ count, active, pop, late }: { count: number; active: boolean; pop: boolean; late: boolean }) {
  // The count that is there when the strip appears does not pop; one that appears or changes later does.
  const first = useRef(count);
  const changed = useRef(late);
  if (count !== first.current) changed.current = true;
  return (
    <span
      key={pop ? count : undefined}
      className={cn(
        'figure inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] px-1 text-[11px] font-[560] leading-none transition-colors duration-press ease-stage',
        active ? 'bg-tint-3 text-fg-1' : 'bg-tint-2 text-fg-3 group-hover:text-fg-2',
        pop && changed.current && 'pop',
      )}
    >
      {count}
    </span>
  );
}
