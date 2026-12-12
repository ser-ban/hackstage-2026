import { describe, expect, it } from 'vitest';
import type { Offer } from '@shared/contracts';
import { groupOffers, inboxPath, offerPath, parseView, viewOfOffer } from './view';

const offer = (id: string, status: Offer['status']) => ({ id, status }) as Offer;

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

describe('groupOffers', () => {
  it('groups by status in the fixed order, keeps the server order, drops empty groups', () => {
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
  });

  it('returns nothing for no offers', () => {
    expect(groupOffers([])).toEqual([]);
  });
});
