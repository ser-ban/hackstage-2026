import { useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface ToastInput {
  title: ReactNode;
  body?: ReactNode;
  /** `live` carries the violet dot: an answer or a counter just arrived for the viewer. */
  tone?: 'neutral' | 'live' | 'error';
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: number;
}

const MAX_STACK = 3;
let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function dismiss(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

/** A brief notice. Imperative; the host is mounted once by PageShell. */
export function toast(input: ToastInput): void {
  const item: ToastItem = { ...input, id: nextId++ };
  items = [...items, item].slice(-MAX_STACK);
  emit();
  setTimeout(() => dismiss(item.id), input.durationMs ?? 4_000);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const snapshot = () => items;

/** Internal: rendered by PageShell. */
export function ToastHost() {
  const list = useSyncExternalStore(subscribe, snapshot, snapshot);
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed bottom-6 right-6 z-toast flex w-[min(360px,calc(100vw-48px))] flex-col gap-3">
      {list.map((t) => (
        <div key={t.id} data-tone={t.tone ?? 'neutral'} className="pointer-events-auto rounded-lg bg-surface-2 p-4 shadow-lift-3">
          <p className="m-0 flex items-center gap-2 text-body font-[560] text-fg-1">
            {t.tone === 'live' ? <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-match" /> : null}
            {t.tone === 'error' ? <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-state-no" /> : null}
            <span className={cn('min-w-0')}>{t.title}</span>
          </p>
          {t.body ? <div className="mt-1 text-body text-fg-2">{t.body}</div> : null}
        </div>
      ))}
    </div>
  );
}
