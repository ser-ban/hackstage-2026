// Pure geometry of the globe, level 3 of the Field. No DOM, no canvas: testable.
// Written from the public mathematics only: points on the parallels of a sphere, three plane
// rotations and an orthographic projection. Every profile is one seat on the sphere and a niche is
// one run of neighbouring seats along a parallel, so the two statements of docs/08-match-field.md
// still hold: one dot is one profile, and a cluster is a first niche.
import type { FieldTuple } from '@shared/contracts';
import { CLUSTER_SLOTS, hash32, tierRadius, type StageGeometry } from './field-layout';

const TAU = Math.PI * 2;
/** Room left between two niches on a parallel, in seats. */
const NICHE_GAP = 1.2;
/** Each parallel starts a little further round than the one above, so the row ends do not line up. */
const ROW_SHIFT = 0.6;
/** The parallels are this much further apart than the seats on one of them, so the eye reads rows. */
const ROW_STRETCH = 1.5;

/** The camera. The axis leans, so the parallels read as tilted rows. Radians. */
export const GLOBE_TILT = 0.3;
export const GLOBE_LEAN = -0.3;

export interface GlobeLayout {
  count: number;
  /** Number of parallels the seats are on. */
  rows: number;
  /** Distance between neighbouring seats on the unit sphere, radians. */
  spacing: number;
  /** Place on the unit sphere; y points to the north pole. */
  ux: Float32Array;
  uy: Float32Array;
  uz: Float32Array;
  /** Dot radius, CSS px (already scaled for small data). */
  r: Float32Array;
  /** 1 = hollow (roster when both lanes are present). */
  hollow: Uint8Array;
  /** Hash parity: the half kept on the third degrade step. */
  keep: Uint8Array;
  /** Niche slot of each dot. */
  slot: Uint8Array;
  index: Map<string, number>;
  bothLanes: boolean;
}

function slotOf(nicheIndex: number): number {
  return ((Math.trunc(nicheIndex) % CLUSTER_SLOTS) + CLUSTER_SLOTS) % CLUSTER_SLOTS;
}

/**
 * One seat per profile, never a filler. The seats lie on evenly spaced parallels, each holding a
 * share of the profiles in proportion to its length, so the dots cover the sphere evenly at any
 * count. The profiles take the seats niche by niche (inside a niche in the order of their id hash),
 * pole to pole, and a gap is left wherever one niche ends and the next begins: a parallel reads as
 * runs of dots, and each run is one niche. The same data always gives the same globe.
 */
export function layoutGlobe(field: readonly FieldTuple[]): GlobeLayout {
  const count = field.length;
  const ux = new Float32Array(count);
  const uy = new Float32Array(count);
  const uz = new Float32Array(count);
  const r = new Float32Array(count);
  const hollow = new Uint8Array(count);
  const keep = new Uint8Array(count);
  const slot = new Uint8Array(count);
  const index = new Map<string, number>();

  const hashes = new Uint32Array(count);
  const order = new Uint32Array(count);
  let roster = 0;
  for (let i = 0; i < count; i += 1) {
    const [id, nicheIndex, , , laneCode] = field[i];
    hashes[i] = hash32(id);
    slot[i] = slotOf(nicheIndex);
    order[i] = i;
    if (laneCode === 0) roster += 1;
    if (!index.has(id)) index.set(id, i);
  }
  const bothLanes = roster > 0 && roster < count;
  const scale = count < 150 ? 1.5 : 1;
  order.sort((p, q) => slot[p] - slot[q] || hashes[p] - hashes[q] || p - q);

  // `spacing` is the distance between seats if they were spread evenly; the parallels are set
  // further apart than that and the seats on each closer, so the dots line up as rows.
  const spacing = Math.sqrt((4 * Math.PI) / Math.max(1, count));
  const rows = Math.max(1, Math.round(Math.PI / (spacing * ROW_STRETCH)));
  const share = new Float64Array(rows);
  let total = 0;
  for (let j = 0; j < rows; j += 1) {
    share[j] = Math.sin((Math.PI * (j + 0.5)) / rows);
    total += share[j];
  }
  // Largest remainders: the seats per parallel add up to exactly the number of profiles.
  const seats = new Uint32Array(rows);
  const byRemainder: { j: number; rest: number }[] = [];
  let given = 0;
  for (let j = 0; j < rows; j += 1) {
    const quota = (count * share[j]) / total;
    seats[j] = Math.floor(quota);
    given += seats[j];
    byRemainder.push({ j, rest: quota - seats[j] });
  }
  byRemainder.sort((p, q) => q.rest - p.rest || p.j - q.j);
  for (let k = 0; k < count - given; k += 1) seats[byRemainder[k % rows].j] += 1;

  let at = 0;
  for (let j = 0; j < rows; j += 1) {
    const n = seats[j];
    if (n === 0) continue;
    const polar = (Math.PI * (j + 0.5)) / rows;
    const y = Math.cos(polar);
    const ring = Math.sin(polar);
    let breaks = 0;
    for (let k = 0; k < n; k += 1) if (slot[order[at + k]] !== slot[order[at + ((k + 1) % n)]]) breaks += 1;
    const unit = TAU / (n + NICHE_GAP * breaks);
    let lon = j * spacing * ROW_SHIFT;
    for (let k = 0; k < n; k += 1) {
      const i = order[at + k];
      ux[i] = Math.cos(lon) * ring;
      uy[i] = y;
      uz[i] = Math.sin(lon) * ring;
      r[i] = tierRadius(field[i][3]) * scale;
      hollow[i] = bothLanes && field[i][4] === 0 ? 1 : 0;
      keep[i] = hashes[i] & 1;
      lon += unit * (slot[order[at + ((k + 1) % n)]] !== slot[i] ? 1 + NICHE_GAP : 1);
    }
    at += n;
  }

  return { count, rows, spacing, ux, uy, uz, r, hollow, keep, slot, index, bothLanes };
}

/**
 * The globe's rotation after `rot` radians of spin about its own axis, as a row-major 3 x 3 matrix
 * written into `out`: the rows give screen x, screen y (up) and depth (towards the viewer) of a
 * point on the unit sphere.
 */
export function globeMatrix(rot: number, out: Float32Array): Float32Array {
  const ca = Math.cos(rot);
  const sa = Math.sin(rot);
  const ct = Math.cos(GLOBE_TILT);
  const st = Math.sin(GLOBE_TILT);
  const cl = Math.cos(GLOBE_LEAN);
  const sl = Math.sin(GLOBE_LEAN);
  out[0] = ca * cl - sa * st * sl;
  out[1] = -ct * sl;
  out[2] = sa * cl + ca * st * sl;
  out[3] = ca * sl + sa * st * cl;
  out[4] = ct * cl;
  out[5] = sa * sl - ca * st * cl;
  out[6] = -sa * ct;
  out[7] = st;
  out[8] = ca * ct;
  return out;
}

/** Gap between the globe at rest and the ring drawn round it, CSS px. */
export const RING_GAP = 14;

export interface GlobeRadii {
  /** Radius while nothing is being matched: the globe fills the stage, with room for its ring. */
  rest: number;
  /** Radius while candidates sit on the orbit: the globe stays inside it. */
  gathered: number;
}

export function globeRadii(geo: StageGeometry, width: number): GlobeRadii {
  // Room at the sides for the ring, and under the ball for the shadow it casts.
  const rest = Math.min(230, Math.max(40, Math.min(width / 2 - 34, (geo.stageH / 2 - 8) / 1.16)));
  const gathered = Math.max(36, Math.min(rest, Math.min(geo.rx, geo.ry) - 30));
  return { rest, gathered };
}

/**
 * Radius of a candidate's circle on the orbit, CSS px: up to 14 when there is room, less
 * when the orbit is crowded, and 0 when the circle would be too small to tell apart (the candidate
 * is then a plain node, as on levels 1 and 2).
 */
export function avatarRadius(count: number, rx: number, ry: number): number {
  if (count <= 0) return 0;
  const perimeter = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry)));
  const r = Math.min(14, (perimeter / count) * 0.38);
  return r >= 7 ? r : 0;
}

/**
 * The magnifier. A point at fraction `u` of the lens radius (0 centre, 1 rim) is drawn at the
 * returned fraction: the centre and the rim stay where they are, the middle spreads by `m`
 * (1 = no lens, at most 2 so the order of points never flips).
 */
export function lensWarp(u: number, m: number): number {
  return u * (m - (m - 1) * u);
}
