import { useEffect, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';

// Checked against docs/16-copy-rules.md and the no-ai-slop skill.
const copy = { label: 'View demo' } as const;

/** The demo film's section on `/` (landing/DemoFilm.tsx). */
const film = () => document.getElementById('ld-film-title')?.closest('section') ?? null;

/** What the button must never lie on: anything a visitor can press or fill in. */
const CONTROLS = 'a[href], button, input, select, textarea, summary, [role="button"], [tabindex="0"]';
/** The clear ground kept around the fixed button, in px (the ring in entry.css is this wide). */
const MARGIN = 10;

const touches = (a: DOMRect, b: DOMRect, by: number) => b.width > 0 && b.height > 0 && b.left < a.right + by && b.right > a.left - by && b.top < a.bottom + by && b.bottom > a.top - by;

/**
 * "View demo": a button in the lower right corner of `/`. A press brings the demo film on screen
 * and starts it. From 720 px wide it is fixed to the window, and it steps away while the film's
 * section is on screen and once the page is past it (there is nothing left to bring up). It also
 * steps away while a control of the page passes under it, so it never covers one, and off the hero
 * film it carries a ring of the page's ground, so the words it passes over stop short of its edge.
 * On a narrower window it stands on the film at the top, in its upper left corner, and leaves with
 * it (entry.css): fixed there, it would cover the words of a door or a section.
 */
export function ViewDemo() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLButtonElement>(null);
  const [past, setPast] = useState(false);
  const [place, setPlace] = useState<{ covers: boolean; onFilm: boolean }>({ covers: false, onFilm: true });

  useEffect(() => {
    const section = film();
    if (!section || typeof IntersectionObserver === 'undefined') return undefined;
    // On screen, or already above the window: either way the button has nothing to offer.
    const watch = new IntersectionObserver(([entry]) => setPast(entry !== undefined && (entry.isIntersecting || entry.boundingClientRect.top < 0)), { threshold: 0.3 });
    watch.observe(section);
    return () => watch.disconnect();
  }, []);

  // Where the button lies now: over a control (it steps away), or on the hero film (no ring there,
  // the film is its ground and the film's own two controls stand 8 px to its left).
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const button = ref.current;
      if (!button) return;
      // Under 720 px it stands on the film and scrolls with it: nothing to measure, nothing to hide from.
      if (getComputedStyle(button).position !== 'fixed') {
        setPlace((was) => (was.covers || !was.onFilm ? { covers: false, onFilm: true } : was));
        return;
      }
      const box = button.getBoundingClientRect();
      const hero = document.querySelector('.hero-film');
      const onFilm = hero ? touches(box, hero.getBoundingClientRect(), MARGIN) : false;
      let covers = false;
      for (const el of document.querySelectorAll<HTMLElement>(CONTROLS)) {
        if (el === button || (onFilm && el.closest('.hero-film'))) continue;
        if (touches(box, el.getBoundingClientRect(), MARGIN)) {
          covers = true;
          break;
        }
      }
      setPlace((was) => (was.covers === covers && was.onFilm === onFilm ? was : { covers, onFilm }));
    };
    const ask = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };
    ask();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    // The page grows as its pictures and films arrive, with no scroll to say so.
    const grown = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(ask);
    grown?.observe(document.body);
    return () => {
      if (frame !== 0) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
      grown?.disconnect();
    };
  }, []);

  const away = past || place.covers;

  const open = () => {
    const section = film();
    if (!section) return;
    section.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    // The press is the visitor's own, so the film may start with its sound.
    const video = section.querySelector('video');
    if (video && video.paused) void video.play().catch(() => undefined);
  };

  return (
    <button type="button" ref={ref} className="hero-film-btn view-demo press" data-away={away} data-ground={place.onFilm ? 'film' : 'page'} tabIndex={away ? -1 : 0} aria-hidden={away} onClick={open}>
      <Play aria-hidden="true" size={14} strokeWidth={2} />
      {copy.label}
    </button>
  );
}
