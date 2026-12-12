import { useEffect, useReducer, useRef } from 'react';
import type { Offer } from '@shared/contracts';

type Status = Offer['status'];
type Row = Pick<Offer, 'id' | 'status'>;

/** How long a changed row keeps its mark: the wash is gone after 1 400 ms. */
const HOLD_MS = 1_800;

/**
 * The offers whose status changed while the list was on screen, with the status they moved to.
 * A row moves to another group when its status changes, so the row itself cannot remember.
 * Opening an offer (sent to viewed) is the viewer's own click and is not a change to announce.
 * Never the first response for `key`; each id stays for 1 800 ms.
 */
export function useStatusChanges(offers: readonly Row[] | undefined, key: string): ReadonlyMap<string, Status> {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const mem = useRef<{ key: string | null; last: Map<string, Status> | null; changed: Map<string, { status: Status; until: number }> }>({
    key: null,
    last: null,
    changed: new Map(),
  });

  useEffect(() => {
    const m = mem.current;
    if (m.key !== key) {
      m.key = key;
      m.last = null;
      if (m.changed.size > 0) {
        m.changed.clear();
        bump();
      }
    }
    if (!offers) return;
    const previous = m.last;
    const next = new Map<string, Status>();
    for (const offer of offers) next.set(offer.id, offer.status);
    m.last = next;
    if (!previous) return;
    let moved = false;
    const now = Date.now();
    for (const [id, status] of next) {
      const before = previous.get(id);
      if (before === undefined || before === status) continue;
      if (before === 'sent' && status === 'viewed') continue;
      m.changed.set(id, { status, until: now + HOLD_MS });
      moved = true;
    }
    if (moved) bump();
  }, [offers, key]);

  // One timer for the next expiry; re-armed after every render.
  useEffect(() => {
    const m = mem.current;
    const now = Date.now();
    let next = Infinity;
    let dropped = false;
    for (const [id, entry] of m.changed) {
      if (entry.until <= now) {
        m.changed.delete(id);
        dropped = true;
      } else if (entry.until < next) next = entry.until;
    }
    if (dropped) bump();
    if (next === Infinity) return;
    const t = setTimeout(bump, next - now + 20);
    return () => clearTimeout(t);
  });

  const out = new Map<string, Status>();
  // Read during render on purpose: the effects above ask for a render whenever the map changes.
  for (const [id, entry] of mem.current.changed) out.set(id, entry.status);
  return out;
}
