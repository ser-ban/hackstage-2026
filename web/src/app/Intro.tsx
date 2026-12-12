import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useReducedMotion } from 'framer-motion';
import { APP_NAME } from '@shared/constants';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = { welcome: ['Welcome', 'to', 'Lyren,'], who: ['Hackstage', 'team.'] } as const;

const SHORT_NAME = APP_NAME.split(' ')[0];

// The mark of the bar (PageShell): twelve dots on a ring, faint at the top to full after one turn.
const DOTS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i * Math.PI) / 6 - Math.PI / 2;
  return { cx: 20 + 9.5 * Math.cos(angle), cy: 20 + 9.5 * Math.sin(angle), opacity: 0.35 + (0.65 * i) / 11 };
});

/** How long the mark and the line hold the middle of the window, and how long the mark takes to reach the bar. */
const HOLD_MS = 2700;
const LAND_MS = 1000;

// Once per load of the page: a refresh plays it again, coming back to `/` inside the app does not.
let played = false;

type Phase = 'gather' | 'land' | 'done';

/**
 * The arrival on `/`: on a dark ground the mark gathers dot by dot in the middle of the window with
 * the name and a line of welcome, then travels to its place in the bar as the ground clears and
 * the page is there. A press or a key sends it to the bar at once. With reduced motion it does not
 * play.
 */
export function Intro() {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(() => (played ? 'done' : 'gather'));
  const [place, setPlace] = useState<{ start: string; end: string; lineTop: number; scale: number } | null>(null);
  const lockup = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduced) {
      played = true;
      setPhase('done');
    }
  }, [reduced]);

  // Where it starts (the middle, large) and where it ends (on the bar's own mark).
  useLayoutEffect(() => {
    const el = lockup.current;
    if (phase === 'done' || !el || place) return;
    const mark = document.querySelector('.nav-logo svg')?.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const scale = Math.max(1.6, Math.min(4.4, (window.innerWidth * 0.62) / w));
    const midY = window.innerHeight * 0.44;
    const endX = mark ? mark.left : 24;
    const endY = mark ? mark.top + mark.height / 2 - h / 2 : 16;
    // Drawn at its large size and shrunk into the bar, so the mark and the name are sharp while they are large.
    setPlace({
      start: `translate(${((window.innerWidth - w * scale) / 2).toFixed(1)}px, ${(midY - (h * scale) / 2).toFixed(1)}px) scale(1)`,
      end: `translate(${endX.toFixed(1)}px, ${endY.toFixed(1)}px) scale(${(1 / scale).toFixed(4)})`,
      lineTop: Math.round(midY + (h * scale) / 2 + 28),
      scale,
    });
  }, [phase, place]);

  useEffect(() => {
    if (phase !== 'gather') return undefined;
    played = true;
    const land = () => setPhase('land');
    const timer = window.setTimeout(land, HOLD_MS);
    window.addEventListener('pointerdown', land);
    window.addEventListener('keydown', land);
    const root = document.documentElement;
    const before = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pointerdown', land);
      window.removeEventListener('keydown', land);
      root.style.overflow = before;
    };
  }, [phase]);

  // While it plays, the bar's own mark waits: the travelling one takes its place, then hands over.
  useEffect(() => {
    if (phase === 'done') return undefined;
    const root = document.documentElement;
    root.dataset.intro = 'on';
    return () => {
      delete root.dataset.intro;
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'land') return undefined;
    // The film under the ground starts from its first frame as the ground clears.
    const film = document.querySelector<HTMLVideoElement>('.hero-film-video');
    if (film) film.currentTime = 0;
    const timer = window.setTimeout(() => setPhase('done'), LAND_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  if (phase === 'done') return null;
  const words = [...copy.welcome, ...copy.who];
  // In the body, not in the page: the page's own entrance (its fade and rise) must not carry the
  // ground with it, or the bar shows for a moment before the ground is there.
  return createPortal(
    <div className="intro" data-phase={phase}>
      <div className="intro-ground" />
      <div ref={lockup} aria-hidden="true" className="intro-lockup" style={{ '--s': place ? place.scale : 1, transform: place ? (phase === 'gather' ? place.start : place.end) : undefined, visibility: place ? 'visible' : 'hidden' } as CSSProperties}>
        <span className="intro-pulse" />
        <svg viewBox="6 6 28 28" className="intro-mark">
          {DOTS.map((dot, i) => (
            <circle key={i} cx={dot.cx.toFixed(2)} cy={dot.cy.toFixed(2)} r="1.75" fill="var(--accent)" fillOpacity={dot.opacity.toFixed(2)} style={{ '--i': i } as CSSProperties} />
          ))}
        </svg>
        <span className="intro-name">{SHORT_NAME}</span>
      </div>
      {place ? (
        <p className="intro-line" style={{ top: place.lineTop }}>
          {words.map((word, i) => (
            <span key={word} data-who={i >= copy.welcome.length} style={{ '--i': i } as CSSProperties}>
              {word}
            </span>
          ))}
        </p>
      ) : null}
    </div>,
    document.body,
  );
}
