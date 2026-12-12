import { useEffect, useReducer } from 'react';
import type { Offer } from '@shared/contracts';

const LIVE_MS = 10_000;

// Module-level on purpose: a remount does not replay arrivals.
const mem = {
  key: null as string | null,
  /** Ids already seen for `key`; null until the first successful response for it. */
  seen: null as Set<string> | null,
  /** id -> time at which it stops being "new". */
  fresh: new Map<string, number>(),
  /** The array that was on screen when the key changed (previous view's data kept as a placeholder). */
  stale: undefined as Offer[] | undefined,
};

/**
 * Ids first seen after the first successful response for `key`. Never the first response;
 * resets when `key` changes; each id stays in the set for 10 000 ms.
 */
export function useNewOfferIds(offers: Offer[] | undefined, key: string): Set<string> {
  const [, bump] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (mem.key !== key) {
      const hadFresh = mem.fresh.size > 0;
      mem.key = key;
      mem.seen = null;
      mem.fresh.clear();
      mem.stale = offers;
      if (hadFresh) bump();
    }
    if (!offers) return;
    // Still the previous view's list, kept on screen while the new one loads: not a response for this key.
    if (mem.seen === null && mem.stale !== undefined && offers === mem.stale) return;
    mem.stale = undefined;
    if (mem.seen === null) {
      mem.seen = new Set(offers.map((o) => o.id));
      return;
    }
    const now = Date.now();
    let changed = false;
    for (const o of offers) {
      if (!mem.seen.has(o.id)) {
        mem.seen.add(o.id);
        mem.fresh.set(o.id, now + LIVE_MS);
        changed = true;
      }
    }
    if (changed) bump();
  }, [offers, key]);

  // One timer for the next expiry; re-armed after every render.
  useEffect(() => {
    const now = Date.now();
    let next = Infinity;
    let dropped = false;
    for (const [id, until] of mem.fresh) {
      if (until <= now) {
        mem.fresh.delete(id);
        dropped = true;
      } else if (until < next) next = until;
    }
    if (dropped) bump();
    if (next === Infinity) return;
    const t = setTimeout(bump, next - now + 20);
    return () => clearTimeout(t);
  });

  const out = new Set<string>();
  if (mem.key === key) {
    const now = Date.now();
    for (const [id, until] of mem.fresh) if (until > now) out.add(id);
  }
  return out;
}
