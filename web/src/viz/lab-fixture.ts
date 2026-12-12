// Fixtures for /lab/matchfield: produced by code from a seeded generator. Handles are invented;
// no real handle appears here.
import { NICHES } from '@shared/constants';
import type { Coverage, CreatorCard, FieldTuple } from '@shared/contracts';

const SYLLABLES = ['ka', 'vo', 'mi', 'ru', 'ze', 'ta', 'lo', 'ni', 'be', 'su', 'dra', 'fen', 'gor', 'pil', 'hax', 'ume'];

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export interface LabFixture {
  field: FieldTuple[];
  /** The first 40 roster profiles of the field, as cards. */
  pool: CreatorCard[];
}

export function makeFixture(size: number, withIndex: boolean): LabFixture {
  const rand = seeded(20261212 + size);
  const pick = () => SYLLABLES[Math.floor(rand() * SYLLABLES.length)];
  const field: FieldTuple[] = [];
  const pool: CreatorCard[] = [];
  for (let i = 0; i < size; i += 1) {
    const handle = `${pick()}${pick()}.${pick()}${i}`;
    const platformCode = Math.floor(rand() * 3);
    const platform = (['instagram', 'tiktok', 'youtube'] as const)[platformCode];
    const id = `${platform}:${handle}`;
    const roll = rand();
    const followers = Math.round(roll < 0.55 ? 4_000 + rand() * 90_000 : roll < 0.9 ? 100_000 + rand() * 390_000 : 500_000 + rand() * 900_000);
    const nicheIndex = Math.floor(rand() * rand() * 25);
    const laneCode = withIndex && rand() < 0.6 ? 1 : 0;
    field.push([id, nicheIndex, platformCode, followers, laneCode]);
    if (laneCode === 0 && pool.length < 40) {
      const a = pick();
      const b = pick();
      pool.push({
        id,
        lane: 'roster',
        platform,
        handle,
        name: `${a[0].toUpperCase()}${a.slice(1)}${pick()} ${b[0].toUpperCase()}${b.slice(1)}${pick()}`,
        kind: 'creator',
        followers,
        tier: followers < 25_000 ? 'nano' : followers < 100_000 ? 'micro' : followers < 500_000 ? 'mid' : 'macro',
        niches: [NICHES[nicheIndex % NICHES.length]],
        city: null,
        engagementPct: 3.5,
        // The lab draws no score; a fixed value satisfies the card shape.
        authority: 50,
        manager: null,
      });
    }
  }
  return { field, pool };
}

export function makeCoverage(kind: 'good' | 'thin' | 'none', field: FieldTuple[], considered: number): Coverage {
  let index = 0;
  for (const node of field) if (node[4] === 1) index += 1;
  return {
    level: kind,
    strictMatches: kind === 'good' ? 14 : kind === 'thin' ? 4 : 1,
    considered,
    rosterSize: field.length - index,
    indexSize: index,
    relaxed: kind === 'thin' ? ['platform'] : [],
    message: kind === 'good' ? '' : 'Thin coverage for this brief. Showing the closest matches.',
  };
}
