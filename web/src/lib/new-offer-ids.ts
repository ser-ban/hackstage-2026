import { useEffect, useReducer } from 'react';
import type { Offer } from '@shared/contracts';
import { emptyArrivalState, observeArrivals, offersEpoch } from './arrivals';

// Module-level on purpose: a remount does not replay arrivals.
const mem = emptyArrivalState<Offer>();

/**
 * Ids first seen after the first successful response for `key`. Never the first response;
 * resets when `key` changes; each id stays in the set for 10 000 ms. A response that follows a
 * server restart or a reset of the offers counts as a first response (the rule is in arrivals.ts).
 */
export function useNewOfferIds(offers: Offer[] | undefined, key: string): Set<string> {
  const [, bump] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (observeArrivals(mem, offers, key, offersEpoch(), Date.now())) bump();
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
