// The small pictures of the landing sections. Each carries one idea with no words in it. Drawn in
// the tokens of docs/07-design.md: white and grey ink, the accent where the rules allow it (a
// fit, a switch that is on, the chosen tile), green for "accepted" as in the inbox. All are
// decoration for assistive technology: the labels beside them say the same.
import type { CSSProperties } from 'react';

const order = (i: number) => ({ '--i': i }) as CSSProperties;

/** "50 for the price of one": one large account on the left, fifty small ones on the right. */
export function OneForFifty() {
  return (
    <svg aria-hidden="true" viewBox="0 0 264 96" className="ld-pic">
      <circle cx="40" cy="48" r="30" fill="none" stroke="var(--fg-2)" strokeWidth="1.5" />
      <text x="40" y="57.5" textAnchor="middle" className="ld-pic-one">
        1
      </text>
      <path d="M92 43h16M92 53h16" stroke="var(--fg-3)" strokeWidth="1.8" strokeLinecap="round" />
      <g className="ld-pic-fifty">
        {Array.from({ length: 50 }, (_, i) => (
          <circle key={i} cx={136 + (i % 10) * 13} cy={22 + Math.floor(i / 10) * 13} r="4" style={order(Math.floor(i / 10) + (i % 10))} />
        ))}
      </g>
    </svg>
  );
}

/** "Control": a clip goes on only through a consent switch that is on. */
export function ClipThroughConsent() {
  return (
    <svg aria-hidden="true" viewBox="0 0 264 96" className="ld-pic">
      {/* The clip. */}
      <rect x="14" y="10" width="44" height="76" rx="9" fill="none" stroke="var(--fg-2)" strokeWidth="1.5" />
      <path d="M30 38.5v19l15-9.5z" fill="var(--fg-1)" />
      <path className="ld-pic-pass" pathLength={1} d="M70 48h28" stroke="var(--fg-3)" strokeWidth="1.8" strokeLinecap="round" style={order(0)} />
      {/* The consent switch, on. */}
      <rect x="108" y="30" width="64" height="36" rx="18" fill="var(--accent)" />
      <g className="ld-pic-thumb">
        <circle cx="154" cy="48" r="13" fill="var(--on-accent)" />
        <path d="M148.2 48.4l4 4 7.4-8.2" fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <path className="ld-pic-pass" pathLength={1} d="M182 48h22m-7-7l7 7-7 7" fill="none" stroke="var(--fg-3)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={order(4)} />
      {/* The clip, shared. */}
      <rect className="ld-pic-late" x="216" y="22" width="32" height="52" rx="7" fill="var(--tint-2)" stroke="var(--fg-1)" strokeWidth="1.5" />
      <path className="ld-pic-late" d="M228 42v12l9.5-6z" fill="var(--fg-1)" />
    </svg>
  );
}

/** "Less input and effort": the inbox, and one offer accepted with a tick. */
export function InboxAccept() {
  const rows = [10, 39, 68];
  return (
    <svg aria-hidden="true" viewBox="0 0 264 96" className="ld-pic">
      {rows.map((y, i) => (
        <g key={y} opacity={i === 0 ? 1 : 0.55}>
          <rect x="1" y={y - 9} width="262" height="26" rx="8" fill={i === 0 ? 'var(--tint-2)' : 'none'} stroke="var(--rule-2)" strokeWidth="1" />
          <circle cx="17" cy={y + 4} r="7" fill="var(--fg-3)" />
          <rect x="32" y={y - 1} width={[74, 58, 66][i]} height="4" rx="2" fill="var(--fg-1)" />
          <rect x="32" y={y + 6.5} width={[46, 52, 40][i]} height="3" rx="1.5" fill="var(--fg-3)" />
          <rect x="150" y={y + 1.5} width="28" height="5" rx="2.5" fill="var(--fg-2)" />
        </g>
      ))}
      {/* The first offer: accepted, as its chip in the inbox says it (green outline, a check). */}
      <rect x="196" y="5" width="56" height="18" rx="9" fill="none" stroke="var(--ok-line)" strokeWidth="1.2" />
      <path className="ld-pic-tick" pathLength={1} d="M205.5 14.2l3.4 3.4 6.4-7.2" fill="none" stroke="var(--state-ok)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="221" y="12" width="23" height="4" rx="2" fill="var(--state-ok)" />
      {/* The others: new, as the inbox marks them. */}
      {[39, 68].map((y) => (
        <g key={y} opacity="0.55">
          <rect x="196" y={y - 5} width="56" height="18" rx="9" fill="var(--accent)" />
          <circle cx="207" cy={y + 4} r="2.6" fill="var(--on-accent)" />
          <rect x="215" y={y + 2} width="26" height="4" rx="2" fill="var(--on-accent)" />
        </g>
      ))}
    </svg>
  );
}

/** Metrics: followers and engagement as bars, Authority as its ring. */
export function MetricsPicture() {
  return (
    <svg aria-hidden="true" viewBox="0 0 168 80" className="ld-pic ld-pic-tile">
      <g className="ld-pic-bars">
        <rect x="2" y="12" width="96" height="8" rx="4" fill="var(--rule-2)" />
        <rect x="2" y="12" width="78" height="8" rx="4" fill="var(--fg-1)" style={order(0)} />
        <rect x="2" y="36" width="96" height="8" rx="4" fill="var(--rule-2)" />
        <rect x="2" y="36" width="34" height="8" rx="4" fill="var(--fg-1)" style={order(1)} />
        <rect x="2" y="60" width="96" height="8" rx="4" fill="var(--rule-2)" />
        <rect x="2" y="60" width="56" height="8" rx="4" fill="var(--fg-1)" style={order(2)} />
      </g>
      <circle cx="136" cy="40" r="25" fill="none" stroke="var(--rule-2)" strokeWidth="5" />
      <circle className="ld-pic-arc" cx="136" cy="40" r="25" fill="none" stroke="var(--fg-1)" strokeWidth="5" strokeLinecap="round" pathLength={100} strokeDasharray="78 100" transform="rotate(-90 136 40)" />
    </svg>
  );
}

/** Admin: a brief on the left becomes an invoice on paper. */
export function AdminPicture() {
  return (
    <svg aria-hidden="true" viewBox="0 0 168 80" className="ld-pic ld-pic-tile">
      {/* The brief. */}
      <rect x="2" y="6" width="54" height="68" rx="7" fill="var(--tint-2)" stroke="var(--rule-3)" strokeWidth="1.2" />
      <rect x="11" y="17" width="22" height="4" rx="2" fill="var(--fg-1)" />
      <rect x="11" y="29" width="36" height="3" rx="1.5" fill="var(--fg-3)" />
      <rect x="11" y="37" width="32" height="3" rx="1.5" fill="var(--fg-3)" />
      <rect x="11" y="45" width="36" height="3" rx="1.5" fill="var(--fg-3)" />
      <rect x="11" y="53" width="20" height="3" rx="1.5" fill="var(--fg-3)" />
      <path className="ld-pic-pass" pathLength={1} d="M68 40h26m-7-7l7 7-7 7" fill="none" stroke="var(--fg-3)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={order(1)} />
      {/* The invoice: the one light surface, paper. */}
      <g className="ld-pic-late">
        <rect x="106" y="4" width="58" height="72" rx="3" fill="var(--doc)" />
        <rect x="114" y="13" width="24" height="4" rx="2" fill="var(--doc-fg)" />
        <rect x="114" y="26" width="42" height="2.5" rx="1.25" fill="var(--doc-fg-2)" />
        <rect x="114" y="33" width="42" height="2.5" rx="1.25" fill="var(--doc-fg-2)" />
        <rect x="114" y="40" width="42" height="2.5" rx="1.25" fill="var(--doc-fg-2)" />
        <rect x="114" y="52" width="42" height="1.6" fill="var(--doc-fg)" />
        <rect x="114" y="59" width="14" height="4" rx="2" fill="var(--doc-fg-2)" />
        <rect x="138" y="58" width="18" height="6" rx="2" fill="var(--doc-fg)" />
      </g>
    </svg>
  );
}

/** Templates: a row of tiles, the recommended one chosen, and the hour to post. */
export function TemplatesPicture() {
  return (
    <svg aria-hidden="true" viewBox="0 0 168 80" className="ld-pic ld-pic-tile">
      {[2, 40].map((x) => (
        <g key={x}>
          <rect x={x} y="14" width="32" height="52" rx="8" fill="none" stroke="var(--rule-3)" strokeWidth="1.2" />
          <rect x={x + 8} y="24" width="10" height="10" rx="3" fill="var(--fg-3)" />
          <rect x={x + 8} y="52" width="16" height="3.5" rx="1.75" fill="var(--fg-3)" />
        </g>
      ))}
      {/* The chosen tile: the accent edge and a tick, as on the brief page. */}
      <rect x="78" y="14" width="32" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="1.5" />
      <rect x="86" y="52" width="16" height="3.5" rx="1.75" fill="var(--fg-1)" />
      <path className="ld-pic-tick" pathLength={1} d="M87.5 29.5l3.6 3.6 6.6-7.4" fill="none" stroke="var(--accent)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* The hour. */}
      <circle cx="144" cy="40" r="19" fill="none" stroke="var(--fg-2)" strokeWidth="1.5" />
      <path d="M144 28v12l8 5" fill="none" stroke="var(--fg-1)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** AI UGC: a clip with a voice, marked as generated the way the product marks it. */
export function UgcPicture() {
  return (
    <svg aria-hidden="true" viewBox="0 0 112 80" className="ld-pic ld-pic-tile">
      <rect x="2" y="2" width="43" height="76" rx="9" fill="var(--tint-2)" stroke="var(--fg-2)" strokeWidth="1.5" />
      <path d="M17.5 30.5v19l15-9.5z" fill="var(--fg-1)" />
      {/* The voice. */}
      <g stroke="var(--fg-2)" strokeWidth="2.4" strokeLinecap="round">
        <path d="M58 36v8" />
        <path d="M66 28v24" />
        <path d="M74 33v14" />
        <path d="M82 24v32" />
        <path d="M90 31v18" />
        <path d="M98 37v6" />
      </g>
      {/* The mark of generated work: the letters, on the neutral badge. */}
      <rect x="8" y="58" width="22" height="14" rx="4" fill="var(--surface-3)" />
      <text x="19" y="68.6" textAnchor="middle" className="ld-pic-ai">
        AI
      </text>
    </svg>
  );
}

/** AI influencers: a person who does not exist (the dashed ring of an example profile), marked as generated. */
export function InfluencerPicture() {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 80" className="ld-pic ld-pic-tile">
      <circle cx="40" cy="40" r="36" fill="none" stroke="var(--fg-3)" strokeWidth="1.5" strokeDasharray="4 5" />
      <circle cx="40" cy="40" r="29" fill="var(--tint-2)" />
      <circle cx="40" cy="32" r="9.5" fill="var(--fg-2)" />
      <path d="M21.5 61.5a18.5 15.5 0 0 1 37 0a29 29 0 0 1-37 0z" fill="var(--fg-2)" />
      {/* The mark of generated work, as a badge on the picture. */}
      <rect x="58" y="57" width="30" height="18" rx="5.5" fill="var(--surface-3)" stroke="var(--surface-1)" strokeWidth="2.5" />
      <text x="73" y="69.6" textAnchor="middle" className="ld-pic-ai">
        AI
      </text>
    </svg>
  );
}
