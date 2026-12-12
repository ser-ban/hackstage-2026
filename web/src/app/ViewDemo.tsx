import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = { label: 'View demo' } as const;

/** The demo film's section on `/` (landing/DemoFilm.tsx). */
const film = () => document.getElementById('ld-film-title')?.closest('section') ?? null;

/**
 * "View demo": a button in the lower right corner of `/`. A press brings the demo film on screen
 * and starts it. From 720 px wide it is fixed to the window, and it steps away while the film's
 * section is on screen and once the page is past it (there is nothing left to bring up). On a
 * narrower window it stands on the film at the top, in its upper left corner, and leaves with it
 * (entry.css): fixed there, it would cover the words of a door or a section.
 */
export function ViewDemo() {
  const reduced = useReducedMotion();
  const [away, setAway] = useState(false);

  useEffect(() => {
    const section = film();
    if (!section || typeof IntersectionObserver === 'undefined') return undefined;
    // On screen, or already above the window: either way the button has nothing to offer.
    const watch = new IntersectionObserver(([entry]) => setAway(entry !== undefined && (entry.isIntersecting || entry.boundingClientRect.top < 0)), { threshold: 0.3 });
    watch.observe(section);
    return () => watch.disconnect();
  }, []);

  const open = () => {
    const section = film();
    if (!section) return;
    section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    // The press is the visitor's own, so the film may start with its sound.
    const video = section.querySelector('video');
    if (video && video.paused) void video.play().catch(() => undefined);
  };

  return (
    <button type="button" className="hero-film-btn view-demo press" data-away={away} tabIndex={away ? -1 : 0} aria-hidden={away} onClick={open}>
      <Play aria-hidden="true" size={14} strokeWidth={2} />
      {copy.label}
    </button>
  );
}
