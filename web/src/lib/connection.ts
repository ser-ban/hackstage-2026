import { useSyncExternalStore } from 'react';

// Connection state from the polls. "reconnecting" after 6 s of failed polls; rendered by PageShell only.
export type ConnectionState = 'ok' | 'reconnecting';

const RECONNECT_AFTER_MS = 6_000;

let failingSince: number | null = null;
let state: ConnectionState = 'ok';
let timer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function set(next: ConnectionState) {
  if (state === next) return;
  state = next;
  listeners.forEach((l) => l());
}

export function reportPollOk(): void {
  failingSince = null;
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  set('ok');
}

export function reportPollFailed(): void {
  const now = Date.now();
  if (failingSince === null) {
    failingSince = now;
    timer = setTimeout(() => {
      timer = null;
      if (failingSince !== null) set('reconnecting');
    }, RECONNECT_AFTER_MS);
    return;
  }
  if (now - failingSince >= RECONNECT_AFTER_MS) set('reconnecting');
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;

export function useConnection(): { state: ConnectionState } {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { state: current };
}
