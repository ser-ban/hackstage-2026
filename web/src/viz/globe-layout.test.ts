import { describe, expect, it } from 'vitest';
import type { FieldTuple } from '@shared/contracts';
import { stageGeometry } from './field-layout';
import { avatarRadius, globeMatrix, globeRadii, layoutGlobe, lensWarp, RING_GAP } from './globe-layout';

function field(count: number, lanes: 'roster' | 'both' = 'roster'): FieldTuple[] {
  return Array.from({ length: count }, (_, i) => [`tiktok:h${i}`, i % 25, 1, 4_000 + i * 2_500, lanes === 'both' && i % 3 === 0 ? 1 : 0]);
}

describe('globe layout (level 3 of the Field)', () => {
  it('draws exactly one dot per profile, never a filler, each on the sphere', () => {
    for (const n of [1, 2, 30, 302, 3000]) {
      const g = layoutGlobe(field(n));
      expect(g.count).toBe(n);
      expect(g.index.size).toBe(n);
      for (let i = 0; i < n; i += 1) expect(Math.hypot(g.ux[i], g.uy[i], g.uz[i])).toBeCloseTo(1, 4);
    }
    expect(layoutGlobe([]).count).toBe(0);
  });

  it('is stable: the same data is the same globe on every run', () => {
    const a = layoutGlobe(field(302));
    const b = layoutGlobe(field(302));
    expect(Array.from(a.ux)).toEqual(Array.from(b.ux));
    expect(Array.from(a.uy)).toEqual(Array.from(b.uy));
    expect(Array.from(a.uz)).toEqual(Array.from(b.uz));
  });

  it('gives every profile its own seat', () => {
    const g = layoutGlobe(field(302));
    let closest = Infinity;
    for (let i = 0; i < g.count; i += 1) {
      for (let j = i + 1; j < g.count; j += 1) {
        closest = Math.min(closest, Math.hypot(g.ux[i] - g.ux[j], g.uy[i] - g.uy[j], g.uz[i] - g.uz[j]));
      }
    }
    expect(closest).toBeGreaterThan(g.spacing * 0.25);
  });

  it('sets the dots in rows: fewer parallels than an even spread would have', () => {
    const g = layoutGlobe(field(302));
    expect(g.rows).toBeLessThan(Math.PI / g.spacing);
    const parallels = new Set(Array.from(g.uy, (y) => y.toFixed(4)));
    expect(parallels.size).toBe(g.rows);
  });

  it('keeps a niche together: every profile has one of its own niche next to it', () => {
    const g = layoutGlobe(field(302));
    for (let i = 0; i < g.count; i += 1) {
      let nearest = Infinity;
      for (let j = 0; j < g.count; j += 1) {
        if (j === i || g.slot[j] !== g.slot[i]) continue;
        nearest = Math.min(nearest, Math.hypot(g.ux[i] - g.ux[j], g.uy[i] - g.uy[j], g.uz[i] - g.uz[j]));
      }
      expect(nearest).toBeLessThan(g.spacing * 2.6);
    }
  });

  it('sizes dots by follower tier and draws small data 1.5 times larger', () => {
    const small = layoutGlobe([['tiktok:a', 0, 1, 10_000, 0]]);
    const large = layoutGlobe(field(200));
    expect(small.r[0]).toBeCloseTo(2.25);
    expect(large.r[0]).toBeCloseTo(1.5);
    expect(large.r[199]).toBeCloseTo(3);
  });

  it('marks the roster hollow only when both lanes are present', () => {
    expect(Array.from(layoutGlobe(field(60)).hollow).every((v) => v === 0)).toBe(true);
    const both = layoutGlobe(field(60, 'both'));
    expect(both.bothLanes).toBe(true);
    expect(both.hollow[0]).toBe(0); // index lane: solid
    expect(both.hollow[1]).toBe(1); // roster lane: hollow
  });

  it('turns without stretching: the rotation is orthonormal and the north pole leans to the viewer', () => {
    const m = globeMatrix(1.234, new Float32Array(9));
    for (let a = 0; a < 3; a += 1) {
      for (let b = 0; b < 3; b += 1) {
        const dot = m[a * 3] * m[b * 3] + m[a * 3 + 1] * m[b * 3 + 1] + m[a * 3 + 2] * m[b * 3 + 2];
        expect(dot).toBeCloseTo(a === b ? 1 : 0, 5);
      }
    }
    expect(m[7]).toBeGreaterThan(0); // depth of the point (0, 1, 0)
    expect(m[4]).toBeGreaterThan(0.5); // and it is still near the top of the screen
  });

  it('fits the globe and its ring in the stage, and inside the orbit once candidates gather', () => {
    for (const [w, h, reserve] of [[960, 540, 104], [425, 490, 44], [736, 499, 62], [320, 240, 104]] as const) {
      const geo = stageGeometry(w, h, reserve);
      const { rest, gathered } = globeRadii(geo, w);
      expect(rest + RING_GAP).toBeLessThanOrEqual(Math.min(w / 2, geo.stageH / 2));
      expect(gathered).toBeLessThanOrEqual(rest);
      expect(gathered).toBeLessThan(Math.min(geo.rx, geo.ry));
    }
  });

  it('gives each candidate a monogram circle that fits the orbit, or none when it would be too small', () => {
    const wide = stageGeometry(960, 540, 104);
    expect(avatarRadius(8, wide.rx, wide.ry)).toBe(12);
    const r40 = avatarRadius(40, wide.rx, wide.ry);
    expect(r40).toBeGreaterThanOrEqual(7);
    expect(r40).toBeLessThanOrEqual(12);
    // Forty circles side by side are not longer than the orbit.
    const perimeter = Math.PI * (3 * (wide.rx + wide.ry) - Math.sqrt((3 * wide.rx + wide.ry) * (wide.rx + 3 * wide.ry)));
    expect(40 * 2 * r40).toBeLessThan(perimeter);
    const small = stageGeometry(320, 240, 104);
    expect(avatarRadius(40, small.rx, small.ry)).toBe(0);
    expect(avatarRadius(0, wide.rx, wide.ry)).toBe(0);
  });

  it('magnifies without tearing: the lens keeps its centre and rim, and never flips the order of points', () => {
    expect(lensWarp(0, 1.6)).toBe(0);
    expect(lensWarp(1, 1.6)).toBeCloseTo(1);
    expect(lensWarp(0.3, 1)).toBeCloseTo(0.3);
    let prev = 0;
    for (let u = 0.05; u <= 1.0001; u += 0.05) {
      const v = lensWarp(u, 1.6);
      expect(v).toBeGreaterThan(prev);
      expect(v).toBeGreaterThanOrEqual(u - 1e-9);
      prev = v;
    }
  });
});
