import { useEffect, useReducer, useRef } from 'react';
import type { Offer } from '@shared/contracts';

type Status = Offer['status'];
type Row = Pick<Offer, 'id' | 'status'>;

/** How long a changed row keeps its mark: the wash is gone after 1 400 ms. */
export const CHANGE_MS = 1_800;

export interface ChangeState {
  key: string | null;
  /** The last response for `key`: id -> status. Null until the first response. */
  last: Map<string, Status> | null;
  /** id -> the status it moved to and the time at which the mark is dropped. */
  changed: Map<string, { status: Status; until: number }>;
}

export function emptyChangeState(): ChangeState {
  return { key: null, last: null, changed: new Map() };
}

/**
 * Takes one render's `offers` for `key`. Returns true when the set of changed ids moved.
 * An offer is changed when its status differs from the previous response for the same key. Never
 * on the first response for a key, never for an offer that was not there before (that is an
 * arrival), and not for sent to viewed: opening an offer is the viewer's own click.
 */
export function observeStatusChanges(state: ChangeState, offers: readonly Row[] | undefined, key: string, now: number): boolean {
  let moved = false;
  if (state.key !== key) {
    state.key = key;
    state.last = null;
    moved = state.changed.size > 0;
    state.changed.clear();
  }
  if (!offers) return moved;
  const previous = state.last;
  const next = new Map<string, Status>();
  for (const offer of offers) next.set(offer.id, offer.status);
  state.last = next;
  if (!previous) return moved;
  for (const [id, status] of next) {
    const before = previous.get(id);
    if (before === undefined || before === status) continue;
    if (before === 'sent' && status === 'viewed') continue;
    state.changed.set(id, { status, until: now + CHANGE_MS });
    moved = true;
  }
  return moved;
}

/**
 * The offers whose status changed while the list was on screen, with the status they moved to.
 * A row moves to another group when its status changes, so the row itself cannot remember.
 * Each id stays for 1 800 ms. The rule is `observeStatusChanges`.
 */
export function useStatusChanges(offers: readonly Row[] | undefined, key: string): ReadonlyMap<string, Status> {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  const mem = useRef<ChangeState>(emptyChangeState());

  useEffect(() => {
    if (observeStatusChanges(mem.current, offers, key, Date.now())) bump();
  }, [offers, key]);

  // One timer for the next expiry; re-armed after every render.
  useEffect(() => {
    const { changed } = mem.current;
    const now = Date.now();
    let next = Infinity;
    let dropped = false;
    for (const [id, entry] of changed) {
      if (entry.until <= now) {
        changed.delete(id);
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
