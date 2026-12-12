import { describe, expect, it } from 'vitest';
import type { RosterItem } from '@shared/contracts';
import { fiftyForOne } from './fifty';

let n = 0;
const item = (name: string, eur: number, followers: number, authority: number, fitLevel: RosterItem['fitLevel'] = 'strong'): RosterItem => {
  n += 1;
  return {
    rank: n,
    fitLevel,
    reason: 'x',
    reasonSource: 'template',
    evidence: [{ kind: 'niche', label: 'music' }],
    caveat: null,
    creator: { id: `tiktok:${name}`, lane: 'roster', platform: 'tiktok', handle: name, name, kind: 'creator', followers, tier: 'mid', niches: ['music'], city: null, engagementPct: 3, authority, manager: null },
    deliverable: { type: 'tiktok_video', qty: 1 },
    estimate: { lowCents: eur * 80, midCents: eur * 100, highCents: eur * 120 },
    anchorCents: eur * 100,
    anchorKind: 'rate_card',
    inBudgetPick: false,
  } as RosterItem;
};
const names = (items: RosterItem[]) => items.map((it) => it.creator.name);

describe('fiftyForOne', () => {
  const roster = [
    item('big', 4000, 1_200_000, 88),
    item('ada', 1500, 205_000, 84),
    item('veghe', 1000, 84_000, 72, 'partial'),
    item('zilnic', 1700, 288_000, 65),
    item('nord', 900, 72_000, 74),
    item('matei', 1800, 229_000, 58, 'partial'),
    item('loose', 300, 20_000, 90, 'loose'),
  ];

  it('one: the most expensive creator the budget still books, with the fee', () => {
    // 4 000 + 10% = 4 400: fits 4 400, not 4 399.
    expect(names(fiftyForOne(roster, 440_000)!.one.items)).toEqual(['big']);
    expect(names(fiftyForOne(roster, 439_900)!.one.items)).toEqual(['matei']);
  });

  it('many: cheaper ones, strong fits cheapest first, then partial, while the total with the fee fits', () => {
    const result = fiftyForOne(roster, 440_000)!;
    // Strong by price: nord 900, ada 1 500, zilnic 1 700 (4 100 + 410 > 4 400, so zilnic does not fit);
    // then partial: veghe 1 000 (3 400 + 340 fits), matei 1 800 (does not).
    expect(names(result.many.items)).toEqual(['nord', 'ada', 'veghe']);
    expect(result.many.subtotalCents).toBe(340_000);
    expect(result.many.totalCents).toBe(374_000);
    expect(result.many.followers).toBe(72_000 + 205_000 + 84_000);
    expect(result.many.authority).toBe(Math.round((74 + 84 + 72) / 3));
    expect(result.one).toMatchObject({ subtotalCents: 400_000, totalCents: 440_000, followers: 1_200_000, authority: 88 });
  });

  it('a loose fit is never picked, and the single one is not counted twice', () => {
    const result = fiftyForOne(roster, 1_200_000)!;
    expect(names(result.many.items)).not.toContain('loose');
    expect(names(result.many.items)).not.toContain('big');
  });

  it('no strip without a budget, when nobody fits, or when fewer than two cheaper creators fit together', () => {
    expect(fiftyForOne(roster, null)).toBeNull();
    expect(fiftyForOne(roster, 10_000)).toBeNull();
    // 1 100: books veghe (1 000 + 100) as the one; only nord is cheaper.
    expect(fiftyForOne(roster, 110_000)).toBeNull();
    expect(fiftyForOne([], 1_200_000)).toBeNull();
  });
});
