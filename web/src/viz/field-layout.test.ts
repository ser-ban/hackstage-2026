import { describe, expect, it } from 'vitest';
import type { FieldTuple } from '@shared/contracts';
import {
  clusterCentre,
  easeStage,
  layoutField,
  lockDelay,
  nodeRadius,
  orbitAngleAt,
  orbitStride,
  orbitTable,
  resolvedRole,
  stageGeometry,
  tierRadius,
} from './field-layout';

function field(count: number, lanes: 'roster' | 'both' = 'roster'): FieldTuple[] {
  return Array.from({ length: count }, (_, i) => [`tiktok:h${i}`, i % 25, 1, 4_000 + i * 2_500, lanes === 'both' && i % 3 === 0 ? 1 : 0]);
}

describe('field layout (08-match-field.md section 4)', () => {
  it('draws exactly one dot per profile, never a filler', () => {
    for (const n of [30, 302, 3000]) expect(layoutField(field(n), 960, 540).count).toBe(n);
  });

  it('is stable: the same id is the same dot on every run', () => {
    const a = layoutField(field(302), 960, 540);
    const b = layoutField(field(302), 960, 540);
    expect(Array.from(a.x)).toEqual(Array.from(b.x));
    expect(Array.from(a.y)).toEqual(Array.from(b.y));
  });

  it('keeps every dot inside the box', () => {
    for (const [w, h] of [[960, 540], [320, 240]] as const) {
      const l = layoutField(field(3000), w, h);
      for (let i = 0; i < l.count; i += 1) {
        expect(l.x[i]).toBeGreaterThanOrEqual(6);
        expect(l.x[i]).toBeLessThanOrEqual(w - 6);
        expect(l.y[i]).toBeGreaterThanOrEqual(6);
        expect(l.y[i]).toBeLessThanOrEqual(h - 6);
      }
    }
  });

  it('sizes dots by follower tier and draws small data 1.5 times larger', () => {
    expect([tierRadius(10_000), tierRadius(60_000), tierRadius(205_300), tierRadius(1_187_400)]).toEqual([1.5, 1.5, 2.25, 3]);
    const small = layoutField([['tiktok:a', 0, 1, 10_000, 0]], 960, 540);
    const large = layoutField(field(200), 960, 540);
    expect(small.r[0]).toBeCloseTo(2.25);
    expect(large.r[0]).toBeCloseTo(1.5);
    expect(nodeRadius(10_000)).toBeGreaterThanOrEqual(4);
  });

  it('marks the roster hollow only when both lanes are present', () => {
    expect(Array.from(layoutField(field(60), 960, 540).hollow).every((v) => v === 0)).toBe(true);
    const both = layoutField(field(60, 'both'), 960, 540);
    expect(both.bothLanes).toBe(true);
    expect(both.hollow[0]).toBe(0); // index lane: solid
    expect(both.hollow[1]).toBe(1); // roster lane: hollow
  });

  it('places a cluster from the niche index alone, inside the unit box', () => {
    const seen = new Set<string>();
    for (let k = 0; k < 25; k += 1) {
      const c = clusterCentre(k);
      expect(Math.abs(c.ux)).toBeLessThanOrEqual(1);
      expect(Math.abs(c.uy)).toBeLessThanOrEqual(1);
      seen.add(`${c.ux.toFixed(3)},${c.uy.toFixed(3)}`);
    }
    expect(seen.size).toBe(25);
    expect(clusterCentre(26)).toEqual(clusterCentre(1));
  });

  it('spaces the orbit by distance, not by angle', () => {
    const rx = 288;
    const ry = 162;
    const table = orbitTable(rx, ry);
    const at = (f: number) => {
      const a = orbitAngleAt(table, f);
      return [Math.cos(a) * rx, Math.sin(a) * ry];
    };
    const gaps: number[] = [];
    for (let i = 0; i < 40; i += 1) {
      const [x0, y0] = at(i / 40);
      const [x1, y1] = at((i + 1) / 40);
      gaps.push(Math.hypot(x1 - x0, y1 - y0));
    }
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThan(2);
    expect(Math.min(...gaps)).toBeGreaterThan(30); // room for a 24 px winner disc and its ring
    expect(orbitAngleAt(table, 0)).toBeCloseTo(-Math.PI / 2);
    expect(orbitAngleAt(table, 1.25)).toBeCloseTo(orbitAngleAt(table, 0.25));
  });

  it('keeps the orbit and every label row above the captions, at every size', () => {
    for (const [w, h] of [[1280, 720], [960, 540], [640, 360], [320, 240]] as const) {
      const reserve = 104;
      const g = stageGeometry(w, h, reserve);
      expect(g.stageH).toBeLessThanOrEqual(Math.max(120, h - reserve));
      // the orbit itself
      expect(g.cy + g.ry).toBeLessThanOrEqual(g.stageH);
      expect(g.cy - g.ry).toBeGreaterThanOrEqual(0);
      // candidates never sit inside the core
      expect(g.ry).toBeGreaterThan(g.coreD / 2);
      expect(g.rx).toBeGreaterThan(g.coreD / 2);
    }
    expect(stageGeometry(960, 540, 104).labels).toBe(true);
    expect(stageGeometry(640, 360, 104).labels).toBe(true);
    expect(stageGeometry(639, 360, 104).labels).toBe(false);
    expect(stageGeometry(640, 359, 104).labels).toBe(false);
  });

  it('spreads the server order over the orbit: every place once, consecutive candidates far apart', () => {
    for (const n of [1, 2, 3, 6, 14, 40]) {
      const stride = orbitStride(n);
      const places = new Set(Array.from({ length: n }, (_, i) => (i * stride) % n));
      expect(places.size).toBe(n);
      if (n >= 6) {
        const gap = Math.min(stride, n - stride) / n;
        expect(gap).toBeGreaterThan(0.15);
      }
    }
  });

  it('locks winners 150 ms apart, compressed so all lock within 600 ms', () => {
    expect(lockDelay(0, 1)).toBe(0);
    expect(lockDelay(2, 3)).toBe(300);
    expect(lockDelay(7, 8)).toBeCloseTo(600);
    expect(lockDelay(1, 8)).toBeCloseTo(600 / 7);
  });

  it('leaves no candidate lit that did not win: by 600 ms winners are locked and the rest are at rest', () => {
    for (const count of [1, 3, 8]) {
      for (let order = 0; order < count; order += 1) {
        expect(resolvedRole(order, count, 600)).toBe('locked');
        // from the first frame a winner is set apart, never a plain candidate dot
        expect(['chosen', 'locked']).toContain(resolvedRole(order, count, 0));
      }
      expect(resolvedRole(0, count, 0)).toBe('locked');
      if (count > 1) expect(resolvedRole(count - 1, count, 0)).toBe('chosen');
    }
    expect(resolvedRole(-1, 8, 0)).toBe('returning');
    expect(resolvedRole(-1, 8, 599)).toBe('returning');
    expect(resolvedRole(-1, 8, 600)).toBe('rest');
    expect(resolvedRole(-1, 8, 5_000)).toBe('rest');
  });

  it('eases from 0 to 1', () => {
    expect(easeStage(-1)).toBe(0);
    expect(easeStage(0)).toBe(0);
    expect(easeStage(1)).toBe(1);
    expect(easeStage(0.5)).toBeGreaterThan(0.9);
  });
});
