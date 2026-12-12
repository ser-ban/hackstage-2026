import { describe, expect, it } from 'vitest';
import type { Offer } from '@shared/contracts';
import { filterCounts, groupOffers, inboxPath, listRows, offerPath, parseView, viewOfOffer, waitingCounts } from './view';

const offer = (id: string, status: Offer['status'], createdAt = '2026-12-12T10:00:00.000Z') => ({ id, status, createdAt }) as Offer;

describe('parseView', () => {
  it('accepts the three views and falls back to the label', () => {
    expect(parseView('mgr_label')).toBe('mgr_label');
    expect(parseView('mgr_agency')).toBe('mgr_agency');
    expect(parseView('independent')).toBe('independent');
    expect(parseView(null)).toBe('mgr_label');
    expect(parseView('nope')).toBe('mgr_label');
  });
});

describe('viewOfOffer', () => {
  it('is the manager, or the independents', () => {
    expect(viewOfOffer({ managerId: 'mgr_agency' })).toBe('mgr_agency');
    expect(viewOfOffer({ managerId: null })).toBe('independent');
  });
});

describe('paths', () => {
  it('builds the list and the detail paths', () => {
    expect(inboxPath('independent')).toBe('/inbox?view=independent');
    expect(offerPath('off_demo_tavo')).toBe('/inbox/o/off_demo_tavo');
  });
});

describe('waitingCounts', () => {
  it('counts only the offers that wait for the manager, per view', () => {
    expect(
      waitingCounts([
        { managerId: 'mgr_label', awaiting: 'manager' },
        { managerId: 'mgr_label', awaiting: 'manager' },
        { managerId: 'mgr_label', awaiting: null },
        { managerId: 'mgr_agency', awaiting: 'brand' },
        { managerId: null, awaiting: 'manager' },
      ]),
    ).toEqual({ mgr_label: 2, mgr_agency: 0, independent: 1 });
  });
});

describe('groupOffers', () => {
  it('orders a group by creation time, newest first, whatever order the server sent', () => {
    const groups = groupOffers([
      offer('old', 'viewed', '2026-12-12T09:00:00.000Z'),
      offer('new', 'sent', '2026-12-12T11:00:00.000Z'),
      offer('mid', 'sent', '2026-12-12T10:00:00.000Z'),
    ]);
    expect(groups[0].offers.map((o) => o.id)).toEqual(['new', 'mid', 'old']);
  });

  it('groups by status in the fixed order, drops empty groups', () => {
    const groups = groupOffers([
      offer('a', 'accepted'),
      offer('b', 'viewed'),
      offer('c', 'sent'),
      offer('d', 'countered'),
      offer('e', 'accepted'),
    ]);
    expect(groups.map((g) => g.key)).toEqual(['new', 'waiting', 'accepted']);
    expect(groups[0].offers.map((o) => o.id)).toEqual(['b', 'c']);
    expect(groups[2].offers.map((o) => o.id)).toEqual(['a', 'e']);
    expect(groups[1].offers.map((o) => o.id)).toEqual(['d']);
  });

  it('returns nothing for no offers', () => {
    expect(groupOffers([])).toEqual([]);
  });
});

describe('the one list while no offer is open (07-design.md section 9)', () => {
  const offers = [
    offer('acc-old', 'accepted', '2026-12-12T08:00:00.000Z'),
    offer('dec', 'declined'),
    offer('sent', 'sent', '2026-12-12T09:00:00.000Z'),
    offer('cnt', 'countered'),
    offer('acc-new', 'accepted', '2026-12-12T11:00:00.000Z'),
    offer('seen', 'viewed', '2026-12-12T10:00:00.000Z'),
  ];

  it('counts every offer under All, and an opened offer still as New', () => {
    expect(filterCounts(offers)).toEqual({ all: 6, new: 2, accepted: 2, declined: 1 });
    expect(filterCounts([])).toEqual({ all: 0, new: 0, accepted: 0, declined: 0 });
  });

  it('puts New first, then the countered offers, Accepted, Declined, each in the order of the groups', () => {
    const rows = listRows(offers, 'all');
    expect(rows.map((r) => r.offer.id)).toEqual(['seen', 'sent', 'cnt', 'acc-new', 'acc-old', 'dec']);
    expect(rows.map((r) => r.group)).toEqual(['new', 'new', 'waiting', 'accepted', 'accepted', 'declined']);
  });

  it('shows only the rows of the chosen filter', () => {
    expect(listRows(offers, 'new').map((r) => r.offer.id)).toEqual(['seen', 'sent']);
    expect(listRows(offers, 'accepted').map((r) => r.offer.id)).toEqual(['acc-new', 'acc-old']);
    expect(listRows(offers, 'declined').map((r) => r.offer.id)).toEqual(['dec']);
    expect(listRows([offer('cnt', 'countered')], 'new')).toEqual([]);
  });
});
