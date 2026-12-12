// The rule behind useNewOfferIds, without React: which offers count as "just arrived".
// Pure apart from the state object it is given, so it is tested without a DOM.

export const LIVE_MS = 10_000;

/** The fields of an offer the rule reads. */
export interface ArrivalOffer {
  id: string;
  createdAt: string;
}

export interface ArrivalState<T extends ArrivalOffer = ArrivalOffer> {
  key: string | null;
  /** The last response for `key`: id -> createdAt. Null until the first response. */
  last: Map<string, string> | null;
  /** id -> time at which it stops being "new". */
  fresh: Map<string, number>;
  /** The list that was on screen when the key changed (the previous view's data kept as a placeholder). */
  stale: readonly T[] | undefined;
  /** The list observed last, whatever the key. */
  seen: readonly T[] | undefined;
  /** The store generation this state was built in (see noteOffersResponse). */
  epoch: number;
}

export function emptyArrivalState<T extends ArrivalOffer>(): ArrivalState<T> {
  return { key: null, last: null, fresh: new Map(), stale: undefined, seen: undefined, epoch: 0 };
}

/**
 * Takes one render's `offers` for `key`. Returns true when the set of new ids changed.
 *
 * An id is new when it was not in the previous response for the same key. Nothing is new when the
 * response is a first one: the first for the key, or the first after the store was replaced
 * (`epoch` moved: the server restarted or its version went back), or one in which an offer we knew
 * came back with another creation time (the seed was restored under the same ids), or one that
 * shares no id with a non-empty previous response.
 */
export function observeArrivals<T extends ArrivalOffer>(
  state: ArrivalState<T>,
  offers: readonly T[] | undefined,
  key: string,
  epoch: number,
  now: number,
): boolean {
  let changed = false;
  if (state.key !== key) {
    changed = state.fresh.size > 0;
    state.key = key;
    state.last = null;
    state.fresh.clear();
    // Only the very list the previous key was showing is a placeholder; any other list is a response.
    state.stale = offers !== undefined && offers === state.seen ? offers : undefined;
  }
  state.seen = offers;
  if (!offers) return changed;
  // Still the previous view's list, kept on screen while the new one loads: not a response for this key.
  if (state.last === null && state.stale !== undefined && offers === state.stale) return changed;
  state.stale = undefined;

  const previous = state.last;
  const next = new Map<string, string>();
  for (const o of offers) next.set(o.id, o.createdAt);
  state.last = next;

  let first = previous === null || epoch !== state.epoch;
  state.epoch = epoch;
  if (!first && previous) {
    let shared = 0;
    for (const [id, createdAt] of next) {
      const before = previous.get(id);
      if (before === undefined) continue;
      shared += 1;
      if (before !== createdAt) {
        first = true; // the same offer, made again: the seed was restored
        break;
      }
    }
    if (!first && previous.size > 0 && next.size > 0 && shared === 0) first = true; // a different store altogether
  }
  if (first) {
    if (state.fresh.size > 0) {
      state.fresh.clear();
      changed = true;
    }
    return changed;
  }
  for (const id of next.keys()) {
    if (!previous!.has(id)) {
      state.fresh.set(id, now + LIVE_MS);
      changed = true;
    }
  }
  return changed;
}

// The store generation, learned from every offers response the client receives.
let epoch = 0;
let lastBootId: string | null = null;
const lastVersion = new Map<string, number>();

/** The current store generation. It moves when the server restarted or was reset to an older version. */
export function offersEpoch(): number {
  return epoch;
}

/** Called for every offers-list response: a new bootId, or a version lower than the last one for the same request, is a new store. */
export function noteOffersResponse(path: string, response: { bootId: string; version: number }): void {
  const before = lastVersion.get(path);
  if ((lastBootId !== null && response.bootId !== lastBootId) || (before !== undefined && response.version < before)) {
    epoch += 1;
    lastVersion.clear();
  }
  lastBootId = response.bootId;
  lastVersion.set(path, response.version);
}
