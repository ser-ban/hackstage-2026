// The geometry of the bridge diagram: brand nodes, threads into the ring, threads out to creators,
// a cloud of community dots. Worked out once per orientation from a fixed seed, so the picture is
// the same on every load. Pure numbers; Bridge.tsx draws them.

export type BridgeOrientation = 'wide' | 'tall';

export interface BridgePoint {
  x: number;
  y: number;
}

export interface BridgeLayout {
  width: number;
  height: number;
  /** The ring's centre and radius. */
  ring: BridgePoint & { r: number };
  /** The dots of the ring: the product's mark at the size of the diagram, faint to full after one turn. */
  ringDots: (BridgePoint & { opacity: number })[];
  brands: BridgePoint[];
  /** One thread per brand, into the ring. */
  threadsIn: string[];
  creators: BridgePoint[];
  /** One thread per creator, out of the ring. */
  threadsOut: string[];
  /** Faint lines from each creator into the cloud. */
  fans: string[];
  community: (BridgePoint & { r: number; opacity: number })[];
  /** Where the three captions sit along the flow, 0 to 1. */
  marks: { brands: number; ring: number; creators: number; communities: number };
}

const BRANDS = 7;
const CREATORS = 9;
const RING_DOTS = 36;
const COMMUNITY = 190;

/** A small seeded generator (linear congruential): the same sequence every time. */
function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const n = (value: number) => Number(value.toFixed(1));

export function bridgeLayout(orientation: BridgeOrientation): BridgeLayout {
  const wide = orientation === 'wide';
  const width = wide ? 1200 : 360;
  const height = wide ? 340 : 560;
  // `t` runs along the flow (left to right, or top to bottom), `s` across it, from -1 to 1.
  const along = wide ? width : height;
  const across = wide ? height : width;
  const reach = across / 2 - (wide ? 18 : 22);
  const at = (t: number, s: number): BridgePoint => (wide ? { x: t * along, y: across / 2 + s * reach } : { x: across / 2 + s * reach, y: t * along });
  const random = seeded(wide ? 11 : 23);

  const ringT = wide ? 0.455 : 0.4;
  const r = wide ? 78 : 62;
  const rT = r / along;
  const ring = { ...at(ringT, 0), r };

  const ringDots = Array.from({ length: RING_DOTS }, (_, i) => {
    const angle = (i / RING_DOTS) * Math.PI * 2 - Math.PI / 2;
    return { x: n(ring.x + r * Math.cos(angle)), y: n(ring.y + r * Math.sin(angle)), opacity: Number((0.3 + (0.7 * i) / (RING_DOTS - 1)).toFixed(2)) };
  });

  const curve = (from: BridgePoint, c1: BridgePoint, c2: BridgePoint, to: BridgePoint) =>
    `M${n(from.x)} ${n(from.y)} C${n(c1.x)} ${n(c1.y)} ${n(c2.x)} ${n(c2.y)} ${n(to.x)} ${n(to.y)}`;

  const brands: BridgePoint[] = [];
  const threadsIn: string[] = [];
  for (let i = 0; i < BRANDS; i += 1) {
    const s = ((i + 0.5) / BRANDS) * 2 - 1 + (random() - 0.5) * 0.08;
    const t = (wide ? 0.03 : 0.045) + random() * (wide ? 0.11 : 0.07);
    const from = at(t, s * 0.92);
    // Threads gather towards the ring's near side.
    const gathered = s * 0.34 * (r / reach);
    const edge = ringT - rT * Math.sqrt(Math.max(0, 1 - (s * 0.34) ** 2)) - 8 / along;
    brands.push({ x: n(from.x), y: n(from.y) });
    threadsIn.push(curve(from, at(t + (edge - t) * 0.5, s * 0.92), at(edge - (edge - t) * 0.35, gathered), at(edge, gathered)));
  }

  const creators: BridgePoint[] = [];
  const threadsOut: string[] = [];
  const creatorT = wide ? 0.665 : 0.66;
  for (let i = 0; i < CREATORS; i += 1) {
    const s = ((i + 0.5) / CREATORS) * 2 - 1;
    const leave = s * 0.42 * (r / reach);
    const edge = ringT + rT * Math.sqrt(Math.max(0, 1 - (s * 0.42) ** 2)) + 8 / along;
    // The column of creators bows a little, so the threads do not end on one line.
    const t = creatorT + (1 - s * s) * (wide ? 0.035 : 0.03) + (random() - 0.5) * 0.012;
    const to = at(t, s * 0.9);
    creators.push({ x: n(to.x), y: n(to.y) });
    threadsOut.push(curve(at(edge, leave), at(edge + (t - edge) * 0.45, leave), at(t - (t - edge) * 0.45, s * 0.9), to));
  }

  const community: BridgeLayout['community'] = [];
  const cloudFrom = wide ? 0.76 : 0.775;
  for (let i = 0; i < COMMUNITY; i += 1) {
    // Denser towards the middle of the cloud, thinning to its edges.
    const t = cloudFrom + (1 - cloudFrom - 0.012) * (0.5 + (random() - 0.5) * (0.35 + 0.65 * random()));
    const s = (random() - 0.5) * 2 * (0.55 + 0.45 * random());
    const weight = random();
    const p = at(t, s * 0.98);
    community.push({ x: n(p.x), y: n(p.y), r: weight < 0.1 ? 2.6 : weight < 0.4 ? 1.8 : 1.3, opacity: Number((0.3 + weight * 0.55).toFixed(2)) });
  }

  const fans: string[] = [];
  for (const creator of creators) {
    for (let k = 0; k < 4; k += 1) {
      const dot = community[Math.floor(random() * community.length)];
      fans.push(`M${creator.x} ${creator.y} L${dot.x} ${dot.y}`);
    }
  }

  return {
    width,
    height,
    ring,
    ringDots,
    brands,
    threadsIn,
    creators,
    threadsOut,
    fans,
    community,
    marks: { brands: wide ? 0.09 : 0, ring: ringT, creators: creatorT + (wide ? 0.02 : -0.075), communities: wide ? 0.88 : 1 },
  };
}
