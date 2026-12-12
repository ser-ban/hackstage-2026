import { describe, expect, it } from 'vitest';
import { emptyArrivalState, LIVE_MS, noteOffersResponse, observeArrivals, offersEpoch } from './arrivals';

const offer = (id: string, createdAt = '2026-12-12T08:00:00.000Z') => ({ id, createdAt });
const fresh = (state: ReturnType<typeof emptyArrivalState>) => [...state.fresh.keys()].sort();

describe('which offers count as just arrived', () => {
  it('never flags the first response', () => {
    const s = emptyArrivalState();
    expect(observeArrivals(s, [offer('a'), offer('b')], 'mgr_label', 0, 1000)).toBe(false);
    expect(fresh(s)).toEqual([]);
  });

  it('flags an offer that arrives later, for 10 seconds', () => {
    const s = emptyArrivalState();
    observeArrivals(s, [offer('a'), offer('b')], 'mgr_label', 0, 1000);
    expect(observeArrivals(s, [offer('c'), offer('a'), offer('b')], 'mgr_label', 0, 2000)).toBe(true);
    expect(fresh(s)).toEqual(['c']);
    expect(s.fresh.get('c')).toBe(2000 + LIVE_MS);
    expect(observeArrivals(s, [offer('c'), offer('a'), offer('b')], 'mgr_label', 0, 3000)).toBe(false);
  });

  it('flags the first offer that arrives in an empty inbox', () => {
    const s = emptyArrivalState();
    observeArrivals(s, [], 'independent', 0, 1000);
    observeArrivals(s, [offer('a')], 'independent', 0, 2000);
    expect(fresh(s)).toEqual(['a']);
  });

  it('starts again when the view changes, and ignores the previous view kept as a placeholder', () => {
    const s = emptyArrivalState();
    const label = [offer('a'), offer('b')];
    observeArrivals(s, label, 'mgr_label', 0, 1000);
    observeArrivals(s, [offer('c'), ...label], 'mgr_label', 0, 2000);
    const kept = [offer('c'), ...label];
    observeArrivals(s, kept, 'mgr_label', 0, 2500);
    expect(observeArrivals(s, kept, 'mgr_agency', 0, 3000)).toBe(true); // the old view's marker goes
    expect(fresh(s)).toEqual([]);
    observeArrivals(s, [offer('x'), offer('y')], 'mgr_agency', 0, 3200); // the first real response
    expect(fresh(s)).toEqual([]);
    observeArrivals(s, [offer('z'), offer('x'), offer('y')], 'mgr_agency', 0, 4000);
    expect(fresh(s)).toEqual(['z']);
  });

  it('flags nothing after a reset that restores the seed under the same ids', () => {
    const s = emptyArrivalState();
    // Stage reset: seven seed offers, no demo campaign.
    observeArrivals(s, [offer('seed_1', 't1'), offer('seed_2', 't1')], 'mgr_label', 0, 1000);
    // Reset: the same seed offers made again, and the demo campaign's offers are back.
    expect(observeArrivals(s, [offer('demo_tavo', 't2'), offer('seed_1', 't2'), offer('seed_2', 't2')], 'mgr_label', 0, 2000)).toBe(false);
    expect(fresh(s)).toEqual([]);
    // After it, a real arrival is flagged again.
    observeArrivals(s, [offer('new', 't3'), offer('demo_tavo', 't2'), offer('seed_1', 't2'), offer('seed_2', 't2')], 'mgr_label', 0, 3000);
    expect(fresh(s)).toEqual(['new']);
  });

  it('clears a marker that was showing when the reset came', () => {
    const s = emptyArrivalState();
    observeArrivals(s, [offer('seed_1', 't1')], 'mgr_label', 0, 1000);
    observeArrivals(s, [offer('mine', 't1'), offer('seed_1', 't1')], 'mgr_label', 0, 2000);
    expect(fresh(s)).toEqual(['mine']);
    expect(observeArrivals(s, [offer('seed_1', 't2')], 'mgr_label', 0, 3000)).toBe(true);
    expect(fresh(s)).toEqual([]);
  });

  it('flags nothing when every id in the response is new', () => {
    const s = emptyArrivalState();
    observeArrivals(s, [offer('a'), offer('b')], 'mgr_label', 0, 1000);
    observeArrivals(s, [offer('x'), offer('y'), offer('z')], 'mgr_label', 0, 2000);
    expect(fresh(s)).toEqual([]);
  });

  it('flags nothing when the store generation moved', () => {
    const s = emptyArrivalState();
    observeArrivals(s, [offer('a'), offer('b')], 'mgr_label', 0, 1000);
    observeArrivals(s, [offer('c'), offer('a'), offer('b')], 'mgr_label', 1, 2000);
    expect(fresh(s)).toEqual([]);
    observeArrivals(s, [offer('d'), offer('c'), offer('a'), offer('b')], 'mgr_label', 1, 3000);
    expect(fresh(s)).toEqual(['d']);
  });

  it('moves the store generation on a new bootId or a version that went down', () => {
    const start = offersEpoch();
    noteOffersResponse('/api/offers?inbox=mgr_label', { bootId: 'boot1', version: 10 });
    noteOffersResponse('/api/offers?inbox=mgr_agency', { bootId: 'boot1', version: 10 });
    noteOffersResponse('/api/offers?inbox=mgr_label', { bootId: 'boot1', version: 12 });
    expect(offersEpoch()).toBe(start);
    noteOffersResponse('/api/offers?inbox=mgr_label', { bootId: 'boot1', version: 3 }); // went down
    expect(offersEpoch()).toBe(start + 1);
    noteOffersResponse('/api/offers?inbox=mgr_agency', { bootId: 'boot1', version: 3 }); // the same reset, seen by another list
    expect(offersEpoch()).toBe(start + 1);
    noteOffersResponse('/api/offers?inbox=mgr_label', { bootId: 'boot2', version: 4 }); // the server restarted
    expect(offersEpoch()).toBe(start + 2);
  });
});
