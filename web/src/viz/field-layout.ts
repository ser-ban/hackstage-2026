// Pure geometry of the Field (docs/08-match-field.md section 4). No DOM, no canvas: testable.
// A dot's cluster, size and lane are data; its exact place inside the cluster is a hash of the id.
import type { FieldTuple } from '@shared/contracts';

/** Number of cluster slots: the niche taxonomy has 25 entries; a larger index wraps. */
export const CLUSTER_SLOTS = 25;
const GOLDEN_ANGLE = 2.399963229728653;

/** FNV-1a, 32-bit. Stable across runs, so a profile is always the same dot. */
export function hash32(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Follower tier to dot radius in CSS px: nano and micro 1.5, mid 2.25, macro 3. */
export function tierRadius(followers: number): number {
  if (followers >= 500_000) return 3;
  if (followers >= 100_000) return 2.25;
  return 1.5;
}

/** Candidate node radius in CSS px: never under 4. */
export function nodeRadius(followers: number): number {
  if (followers >= 500_000) return 6;
  if (followers >= 100_000) return 5;
  return 4;
}

/** Centre of a niche cluster, as a fraction of the half-width and half-height, from the niche index only. */
export function clusterCentre(nicheIndex: number): { ux: number; uy: number } {
  const k = ((Math.trunc(nicheIndex) % CLUSTER_SLOTS) + CLUSTER_SLOTS) % CLUSTER_SLOTS;
  const angle = k * GOLDEN_ANGLE + 0.5;
  // From 0.42 outward, so no cluster is centred under the core.
  const reach = 0.36 + 0.64 * Math.sqrt((k + 0.5) / CLUSTER_SLOTS);
  return { ux: Math.cos(angle) * reach, uy: Math.sin(angle) * reach };
}

export interface FieldLayout {
  count: number;
  width: number;
  height: number;
  /** Rest position, CSS px. */
  x: Float32Array;
  y: Float32Array;
  /** Dot radius, CSS px (already scaled for small data). */
  r: Float32Array;
  /** Drift phase, radians. */
  phase: Float32Array;
  /** Resting alpha, 0.55 to 0.8. */
  alpha: Float32Array;
  /** Distance from the core, CSS px. */
  dist: Float32Array;
  /** 1 = hollow (roster when both lanes are present). */
  hollow: Uint8Array;
  /** Hash parity: the half kept on the third degrade step. */
  keep: Uint8Array;
  /** Dot indices sorted by distance from the core (for the parsing pulse). */
  byDist: Uint32Array;
  index: Map<string, number>;
  bothLanes: boolean;
}

/** Lays out one dot per tuple. Never pads: fewer than 150 profiles are drawn 1.5 times larger instead. */
export function layoutField(
  field: readonly FieldTuple[],
  width: number,
  height: number,
  core?: { x: number; y: number },
): FieldLayout {
  const count = field.length;
  const x = new Float32Array(count);
  const y = new Float32Array(count);
  const r = new Float32Array(count);
  const phase = new Float32Array(count);
  const alpha = new Float32Array(count);
  const dist = new Float32Array(count);
  const hollow = new Uint8Array(count);
  const keep = new Uint8Array(count);
  const index = new Map<string, number>();

  const perCluster = new Uint32Array(CLUSTER_SLOTS);
  let roster = 0;
  for (const node of field) {
    perCluster[((Math.trunc(node[1]) % CLUSTER_SLOTS) + CLUSTER_SLOTS) % CLUSTER_SLOTS] += 1;
    if (node[4] === 0) roster += 1;
  }
  const bothLanes = roster > 0 && roster < count;
  const scale = count < 150 ? 1.5 : 1;
  const cx = width / 2;
  const cy = height / 2;
  const halfW = Math.max(40, width / 2 - 28);
  const halfH = Math.max(40, height / 2 - 28);
  const maxSpread = Math.min(width, height) * 0.17;

  for (let i = 0; i < count; i += 1) {
    const [id, nicheIndex, , followers, laneCode] = field[i];
    const slot = ((Math.trunc(nicheIndex) % CLUSTER_SLOTS) + CLUSTER_SLOTS) % CLUSTER_SLOTS;
    const centre = clusterCentre(slot);
    const h = hash32(id);
    const h2 = hash32(`${id}#`);
    const spread = Math.min(maxSpread, 10 + 5.5 * Math.sqrt(perCluster[slot]));
    const angle = ((h & 0xffff) / 0xffff) * Math.PI * 2;
    const reach = Math.sqrt(((h >>> 16) & 0xffff) / 0xffff) * spread;
    x[i] = Math.min(width - 6, Math.max(6, cx + centre.ux * halfW + Math.cos(angle) * reach));
    y[i] = Math.min(height - 6, Math.max(6, cy + centre.uy * halfH + Math.sin(angle) * reach));
    r[i] = tierRadius(followers) * scale;
    phase[i] = ((h2 & 0xffff) / 0xffff) * Math.PI * 2;
    alpha[i] = 0.55 + (((h2 >>> 16) & 0xff) / 0xff) * 0.25;
    dist[i] = Math.hypot(x[i] - (core ? core.x : cx), y[i] - (core ? core.y : cy));
    hollow[i] = bothLanes && laneCode === 0 ? 1 : 0;
    keep[i] = h & 1;
    if (!index.has(id)) index.set(id, i);
  }

  const byDist = new Uint32Array(count);
  for (let i = 0; i < count; i += 1) byDist[i] = i;
  byDist.sort((a, b) => dist[a] - dist[b]);

  return { count, width, height, x, y, r, phase, alpha, dist, hollow, keep, byDist, index, bothLanes };
}

export interface StageGeometry {
  /** Centre of the core and of the orbit, CSS px. */
  cx: number;
  cy: number;
  /** Height left for the core, the orbit and the labels once the captions have their room. */
  stageH: number;
  /** Diameter of the drawn core. */
  coreD: number;
  /** Radii of the ellipse the candidates gather on. */
  rx: number;
  ry: number;
  /** Labels are drawn from 640 x 360 up; below that only the captions carry text. */
  labels: boolean;
}

/**
 * Where everything around the core goes. `reserve` is the height the captions take at the bottom:
 * the orbit and every label stay above it at any size.
 */
export function stageGeometry(width: number, height: number, reserve: number): StageGeometry {
  const stageH = Math.max(120, height - Math.max(0, reserve));
  const coreD = Math.min(170, Math.max(64, Math.min(width, stageH) * 0.36));
  const ry = Math.max(coreD / 2 + 26, Math.min(stageH * 0.5 - 74, stageH * 0.36));
  const rx = Math.max(coreD / 2 + 40, Math.min(width * 0.3, width / 2 - 150));
  return {
    cx: width / 2,
    cy: stageH / 2,
    stageH,
    coreD,
    rx,
    ry,
    labels: width >= 640 && height >= 360,
  };
}

/**
 * Stride that turns the server's order into places on the orbit: candidate i sits at place
 * (i * stride) mod count. Coprime with count, so every place is used once, and close to 0.382 of the
 * way round, so consecutive candidates sit far apart: attention then crosses the network instead of
 * creeping to a neighbour, and the labels of the last few visited never crowd.
 */
export function orbitStride(count: number): number {
  if (count < 5) return 1;
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  let stride = Math.max(2, Math.round(count * 0.382));
  while (gcd(stride, count) !== 1) stride += 1;
  return stride % count;
}

const ORBIT_SAMPLES = 720;

/**
 * Table from a fraction of the orbit's length (0 to 1, starting at the top, clockwise) to the ellipse
 * angle there, so candidates sit at equal distances along the ellipse and never crowd at its sides.
 */
export function orbitTable(rx: number, ry: number): Float32Array {
  const lengths = new Float32Array(ORBIT_SAMPLES + 1);
  let px = 0;
  let py = -ry;
  for (let k = 1; k <= ORBIT_SAMPLES; k += 1) {
    const a = -Math.PI / 2 + (k / ORBIT_SAMPLES) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    lengths[k] = lengths[k - 1] + Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  const total = lengths[ORBIT_SAMPLES] || 1;
  const table = new Float32Array(ORBIT_SAMPLES + 1);
  let k = 0;
  for (let j = 0; j <= ORBIT_SAMPLES; j += 1) {
    const want = (j / ORBIT_SAMPLES) * total;
    while (k < ORBIT_SAMPLES - 1 && lengths[k + 1] < want) k += 1;
    const span = lengths[k + 1] - lengths[k] || 1;
    const at = k + Math.min(1, Math.max(0, (want - lengths[k]) / span));
    table[j] = -Math.PI / 2 + (at / ORBIT_SAMPLES) * Math.PI * 2;
  }
  return table;
}

/** The ellipse angle at a fraction of the orbit's length; the fraction wraps. */
export function orbitAngleAt(table: Float32Array, fraction: number): number {
  const n = table.length - 1;
  const f = (fraction - Math.floor(fraction)) * n;
  const k = Math.min(n - 1, Math.floor(f));
  return table[k] + (table[k + 1] - table[k]) * (f - k);
}

/** The one easing of the product: cubic-bezier(0.16, 1, 0.3, 1), approximated as an exponential ease-out. */
export function easeStage(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.pow(2, -10 * t);
}

/**
 * What a candidate is once the result is in, `sinceMs` after resolve. A winner is set apart from the
 * first frame (`chosen`: its monogram, still neutral) and takes the accent at its lock time (`locked`);
 * everything else is on its way back (`returning`) and is an ordinary dot again after 600 ms (`rest`).
 * No candidate that did not win stays lit.
 */
export function resolvedRole(order: number, count: number, sinceMs: number): 'chosen' | 'locked' | 'returning' | 'rest' {
  if (order >= 0) return sinceMs >= lockDelay(order, count) ? 'locked' : 'chosen';
  return sinceMs >= 600 ? 'rest' : 'returning';
}

/** Lock time of winner `i` of `count`, ms after resolve: 150 ms apart, compressed so all lock within 600 ms. */
export function lockDelay(i: number, count: number): number {
  if (count <= 1) return 0;
  return i * Math.min(150, 600 / (count - 1));
}
