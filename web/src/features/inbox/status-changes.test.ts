import { describe, expect, it } from 'vitest';
import { CHANGE_MS, emptyChangeState, observeStatusChanges } from './status-changes';

const row = (id: string, status: 'sent' | 'viewed' | 'countered' | 'accepted' | 'declined') => ({ id, status });

describe('inbox: which rows changed while the viewer watched', () => {
  it('marks nothing on the first response for a view', () => {
    const state = emptyChangeState();
    expect(observeStatusChanges(state, [row('a', 'accepted')], 'mgr_label', 0)).toBe(false);
    expect(state.changed.size).toBe(0);
  });

  it('marks an offer whose status moved, with the status it moved to and when the mark is dropped', () => {
    const state = emptyChangeState();
    observeStatusChanges(state, [row('a', 'viewed'), row('b', 'countered')], 'mgr_label', 0);
    expect(observeStatusChanges(state, [row('a', 'accepted'), row('b', 'countered')], 'mgr_label', 1_000)).toBe(true);
    expect([...state.changed]).toEqual([['a', { status: 'accepted', until: 1_000 + CHANGE_MS }]]);
  });

  it('does not announce the viewer opening an offer, or an offer that just arrived', () => {
    const state = emptyChangeState();
    observeStatusChanges(state, [row('a', 'sent')], 'mgr_label', 0);
    expect(observeStatusChanges(state, [row('a', 'viewed'), row('new', 'sent')], 'mgr_label', 1_000)).toBe(false);
    expect(state.changed.size).toBe(0);
  });

  it('starts again when the view changes: the other view\'s first response marks nothing', () => {
    const state = emptyChangeState();
    observeStatusChanges(state, [row('a', 'viewed')], 'mgr_label', 0);
    observeStatusChanges(state, [row('a', 'declined')], 'mgr_label', 1_000);
    expect(observeStatusChanges(state, [row('a', 'accepted')], 'mgr_agency', 2_000)).toBe(true);
    expect(state.changed.size).toBe(0);
    expect(observeStatusChanges(state, [row('a', 'accepted')], 'mgr_agency', 3_000)).toBe(false);
  });

  it('keeps the last response while a view is loading', () => {
    const state = emptyChangeState();
    observeStatusChanges(state, [row('a', 'viewed')], 'mgr_label', 0);
    expect(observeStatusChanges(state, undefined, 'mgr_label', 500)).toBe(false);
    expect(observeStatusChanges(state, [row('a', 'countered')], 'mgr_label', 1_000)).toBe(true);
    expect(state.changed.get('a')?.status).toBe('countered');
  });
});
