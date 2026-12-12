import { useSyncExternalStore, type ReactNode } from 'react';

export interface ToastInput {
  title: ReactNode;
  body?: ReactNode;
  /** `live` carries the violet dot: an answer or a counter just arrived for the viewer. */
  tone?: 'neutral' | 'live' | 'error';
  durationMs?: number;
}

interface ToastItem extends ToastInput {
  id: number;
  leaving: boolean;
}

const MAX_STACK = 3;
/** Room for the exit animation (dur-move) before the node is dropped. */
const EXIT_MS = 400;

let items: ToastItem[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function remove(id: number) {
  items = items.filter((t) => t.id !== id);
  emit();
}

function dismiss(id: number) {
  if (!items.some((t) => t.id === id && !t.leaving)) return;
  items = items.map((t) => (t.id === id ? { ...t, leaving: true } : t));
  emit();
  setTimeout(() => remove(id), EXIT_MS);
}

/** A brief notice. Imperative; the host is mounted once by PageShell. At most three stacked. */
export function toast(input: ToastInput): void {
  const item: ToastItem = { ...input, id: nextId++, leaving: false };
  items = [...items, item];
  const staying = items.filter((t) => !t.leaving);
  for (const extra of staying.slice(0, Math.max(0, staying.length - MAX_STACK))) dismiss(extra.id);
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
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-6 right-6 z-toast flex w-[min(380px,calc(100vw-48px))] flex-col gap-3"
    >
      {list.map((t) => (
        <div
          key={t.id}
          data-tone={t.tone ?? 'neutral'}
          className={`lift-3 pointer-events-auto rounded-lg p-4 ${t.leaving ? 'anim-sink-out' : 'anim-rise-in'}`}
        >
          <p className="m-0 flex items-baseline gap-2 text-body font-[560] text-fg-1">
            {t.tone === 'live' ? (
              <span aria-hidden="true" className="anim-pulse-twice h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-full bg-match" />
            ) : null}
            {t.tone === 'error' ? <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-full bg-state-no" /> : null}
            <span className="min-w-0">{t.title}</span>
          </p>
          {t.body ? <div className="mt-1 text-body text-fg-2">{t.body}</div> : null}
        </div>
      ))}
    </div>
  );
}
