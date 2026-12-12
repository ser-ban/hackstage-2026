import type { KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

export interface TabsProps {
  /** The active item's value. */
  value: string;
  onChange: (value: string) => void;
  items: { value: string; label: string; count?: number }[];
  className?: string;
}

/** The strip only; the screen renders the panel for `value`. */
export function Tabs({ value, onChange, items, className }: TabsProps) {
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
    <div role="tablist" onKeyDown={onKeyDown} className={// The strip is at least 44 px tall and clips, so a tab drawn shorter keeps a 44 px hit area inside it.
      cn('flex min-h-11 flex-nowrap items-end gap-6 overflow-x-auto shadow-[inset_0_-1px_0_var(--rule-1)]', className)}>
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
              'hit-44 hit-up inline-flex h-11 min-w-11 shrink-0 cursor-pointer justify-center items-center gap-2 whitespace-nowrap border-b-2 text-body font-[520] transition-colors duration-press ease-stage',
              active ? 'border-match text-fg-1' : 'border-transparent text-fg-3 hover:text-fg-1',
            )}
          >
            {it.label}
            {it.count !== undefined ? (
              <span className="tabular inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-surface-3 px-2 text-label text-fg-2">
                {it.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
