import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { PenLine } from 'lucide-react';
import { useMeta } from '@/lib';
import { cn } from '@/lib/cn';
import { Avatar, Chip, FitTag, Money, PlatformIcon, StatusPill } from '@/ui';

// The three moments of the product, in order, drawn with the real primitives over the match visual
// on `/`. Illustrations: hidden from assistive technology, no pointer, no new words. The brief is the
// first sample brief of the data, the profile a fictional one from the example roster, the amount
// the agreed price of the demo offer.
const SAMPLE_LABEL = 'Energy drink launch';
const PROFILE = { id: 'tiktok:tavo', name: 'TAVO' } as const;
const AGREED_CENTS = 400_000;

// The threads fade in as their fragment arrives. Reduced motion: they are simply there.
const line = { strokeWidth: 1, strokeLinecap: 'round', vectorEffect: 'non-scaling-stroke' } as const;
const thread = (delayMs: number) => ({ animationDelay: `${delayMs}ms`, animationDuration: '600ms', animationFillMode: 'backwards' }) as const;
const threadMask = 'radial-gradient(circle 74px at 50% 50%, transparent 97%, #000 100%)';

interface FragmentProps {
  /** Where it sits in the hero's right column. */
  className: string;
  /** When it arrives, after the page. */
  delayMs: number;
  /** How far it drifts, in px, and how long one loop takes, in seconds. */
  drift: number;
  period: number;
  children: ReactNode;
}

/** A floating piece of the product: arrives with `rise`, then drifts a few pixels on a slow loop. Still under reduced motion. */
function Fragment({ className, delayMs, drift, period, children }: FragmentProps) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={cn('absolute', className)}
      animate={reduced ? undefined : { y: [0, -drift, 0] }}
      transition={{ duration: period, repeat: Infinity, ease: 'easeInOut', delay: delayMs / 1000 }}
    >
      <div className="rise lift-3 rounded-lg" style={{ animationDelay: `${delayMs}ms`, animationDuration: '420ms' }}>
        {children}
      </div>
    </motion.div>
  );
}

/** A brief, a profile that fits, an accepted offer: what happens after "Write a brief". */
export function EntryStory({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const meta = useMeta();
  const sample = meta.data?.sampleBriefs.find((brief) => brief.label === SAMPLE_LABEL);
  return (
    <div aria-hidden="true" className={cn('pointer-events-none select-none', className)}>
      {/* The thread of the story: the brief goes to the core, the core finds the profile (the one violet
          link: a match), the profile's answer closes the offer. Drawn in the column's own percentages;
          the cards cover the ends and a hole keeps the lines off the core. */}
      <svg
        className="absolute inset-0 hidden h-full w-full overflow-visible lg:block"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        fill="none"
        style={{ maskImage: threadMask, WebkitMaskImage: threadMask }}
      >
        <path className={reduced ? undefined : 'anim-fade-in'} style={reduced ? undefined : thread(700)} d="M 27 20 C 27 38, 38 48, 50 50" stroke="var(--rule-3)" strokeDasharray="2 5" {...line} />
        <path className={reduced ? undefined : 'anim-fade-in'} style={reduced ? undefined : thread(1000)} d="M 50 50 L 86 49" stroke="var(--match)" {...line} />
        <path className={reduced ? undefined : 'anim-fade-in'} style={reduced ? undefined : thread(1380)} d="M 86 52 C 86 74, 63 86, 36 85.5" stroke="var(--rule-3)" strokeDasharray="2 5" {...line} />
      </svg>

      <Fragment className="left-[2%] top-[9%] w-[248px] lg:left-[4%] xl:top-[11%]" delayMs={520} drift={5} period={9}>
        <div className="flex flex-col gap-2 p-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-tint-2 text-fg-1 shadow-[inset_0_0_0_1px_var(--rule-2)]">
              <PenLine size={12} strokeWidth={1.9} />
            </span>
            <Chip>{SAMPLE_LABEL}</Chip>
          </div>
          {sample ? <p className="m-0 line-clamp-2 text-label text-fg-2">{sample.text}</p> : null}
        </div>
      </Fragment>

      <Fragment className="right-0 top-[60%] lg:top-[43%]" delayMs={900} drift={6} period={11}>
        <div className="flex items-center gap-3 py-2.5 pl-2.5 pr-4">
          <Avatar id={PROFILE.id} name={PROFILE.name} size="md" ring="match" className="m-[3px]" />
          <div className="flex flex-col gap-0.5">
            <span className="flex items-center gap-1.5 text-h3 text-fg-1">
              {PROFILE.name}
              <PlatformIcon platform="tiktok" size={16} className="text-fg-3" />
            </span>
            <FitTag level="strong" />
          </div>
        </div>
      </Fragment>

      <Fragment className="bottom-[7%] left-[2%] lg:bottom-[10%] lg:left-[16%] xl:bottom-[13%]" delayMs={1280} drift={4} period={8}>
        <div className="flex items-center gap-3 py-2.5 pl-3 pr-3.5">
          <StatusPill status="accepted" awaiting={null} viewer="brand" size="sm" />
          <Money cents={AGREED_CENTS} size="lg" tone="gold" />
        </div>
      </Fragment>
    </div>
  );
}
