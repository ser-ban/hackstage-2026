import { useMemo, type CSSProperties } from 'react';
import { bridgeLayout, type BridgeLayout, type BridgeOrientation } from './bridge-layout';
import { copy } from './copy';
import { useReveal } from './use-reveal';

const order = (i: number) => ({ '--i': i }) as CSSProperties;
const pct = (value: number) => `${(value * 100).toFixed(2)}%`;

/** One brand: a small plate, as a logo sits on a shelf. */
function BrandNode({ x, y, i }: { x: number; y: number; i: number }) {
  return <rect className="ld-b-brand" style={order(i)} x={x - 17} y={y - 8} width="34" height="16" rx="4" />;
}

/** One creator: a ring with a head and shoulders, in the accent (the profiles that fit). */
function CreatorNode({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g className="ld-b-creator" style={order(i)} transform={`translate(${x} ${y})`}>
      <circle r="9.5" className="ld-b-creator-ring" />
      <circle cy="-2.4" r="2.7" className="ld-b-creator-fill" />
      <path d="M-4.9 5.6a4.9 4.2 0 0 1 9.8 0z" className="ld-b-creator-fill" />
    </g>
  );
}

function Stage({ layout, orientation }: { layout: BridgeLayout; orientation: BridgeOrientation }) {
  const { width, height, ring, marks } = layout;
  const wide = orientation === 'wide';
  // A caption sits at its place along the flow: under the picture when it is wide, on it when tall.
  const place = (t: number): CSSProperties => (wide ? { left: pct(t) } : { top: pct(t) });
  return (
    <div className="ld-bridge-stage" data-orientation={orientation}>
      <svg aria-hidden="true" viewBox={`0 0 ${width} ${height}`} className="ld-bridge-svg">
        <g className="ld-b-fans">
          {layout.fans.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g className="ld-b-in">
          {layout.threadsIn.map((d, i) => (
            <path key={i} d={d} pathLength={1} style={order(i)} />
          ))}
        </g>
        <g className="ld-b-out">
          {layout.threadsOut.map((d, i) => (
            <path key={i} d={d} pathLength={1} style={order(i)} />
          ))}
        </g>
        <g className="ld-b-community">
          {layout.community.map((dot, i) => (
            <circle key={i} cx={dot.x} cy={dot.y} r={dot.r} fillOpacity={dot.opacity} />
          ))}
        </g>
        <g>
          {layout.brands.map((p, i) => (
            <BrandNode key={i} x={p.x} y={p.y} i={i} />
          ))}
        </g>
        <g className="ld-b-ring">
          {layout.ringDots.map((dot, i) => (
            <circle key={i} cx={dot.x} cy={dot.y} r={wide ? 2.6 : 2.2} fillOpacity={dot.opacity} />
          ))}
        </g>
        <g>
          {layout.creators.map((p, i) => (
            <CreatorNode key={i} x={p.x} y={p.y} i={i} />
          ))}
        </g>
      </svg>
      <span className="ld-ring-label" style={{ left: pct(ring.x / width), top: pct(ring.y / height) }}>
        {copy.bridge.ring[0]}
        <br />
        {copy.bridge.ring[1]}
      </span>
      <span className="ld-cap" data-at="brands" style={place(marks.brands)}>
        {copy.bridge.brands}
      </span>
      <span className="ld-cap" data-at="creators" style={place(marks.creators)}>
        {copy.bridge.creators}
      </span>
      <span className="ld-cap" data-at="communities" style={place(marks.communities)}>
        {copy.bridge.communities}
      </span>
    </div>
  );
}

/**
 * What the product is, drawn: brands on one side, their real communities on the other, creators
 * between them, and the ring of Creator Intelligence that the threads pass through. The picture
 * draws itself once when it reaches the viewport: the brands, the threads into the ring, the ring,
 * the threads out, the creators, the cloud. At rest (and under reduced motion) it is whole.
 * Two drawings of the same thing: across from 720 px, top to bottom under it.
 */
export function Bridge() {
  const { ref, state } = useReveal<HTMLElement>();
  const wide = useMemo(() => bridgeLayout('wide'), []);
  const tall = useMemo(() => bridgeLayout('tall'), []);
  return (
    <figure ref={ref} className="ld-bridge" data-draw={state} aria-label={copy.bridge.alt}>
      <Stage layout={wide} orientation="wide" />
      <Stage layout={tall} orientation="tall" />
    </figure>
  );
}
