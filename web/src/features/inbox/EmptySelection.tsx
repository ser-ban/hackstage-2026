import { Fragment } from 'react';
import { MailOpen } from 'lucide-react';
import type { Offer } from '@shared/contracts';
import { cn } from '@/lib';
import { Surface } from '@/ui';
import { copy } from './copy';
import { PopCount } from './PopCount';
import { groupOffers } from './view';

export interface EmptySelectionProps {
  /** The open view's offers, for the line of counts. Absent while they load. */
  offers?: Offer[];
  className?: string;
}

/** Rings of dots around the glyph: the mark of the app, drawn large and faint. */
function Rings() {
  const rings = [
    { r: 46, n: 28, o: 0.3 },
    { r: 70, n: 40, o: 0.17 },
    { r: 94, n: 52, o: 0.08 },
  ];
  return (
    <svg aria-hidden="true" width="200" height="200" viewBox="-100 -100 200 200" fill="currentColor" className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-fg-2">
      {rings.map((ring) =>
        Array.from({ length: ring.n }, (_, i) => {
          const a = (i / ring.n) * Math.PI * 2 - Math.PI / 2;
          return <circle key={`${ring.r}-${i}`} cx={(Math.cos(a) * ring.r).toFixed(2)} cy={(Math.sin(a) * ring.r).toFixed(2)} r={1.1} opacity={ring.o} />;
        }),
      )}
    </svg>
  );
}

/** The detail pane while no offer is open: what to do, and how many offers sit in each state. */
export function EmptySelection({ offers, className }: EmptySelectionProps) {
  const groups = offers ? groupOffers(offers) : [];
  return (
    <Surface level={1} padding="none" className={cn('relative items-center justify-center overflow-hidden', className)}>
      <div aria-hidden="true" className="tex-dots" style={{ zIndex: 0, maskImage: 'radial-gradient(ellipse 60% 60% at 50% 46%, #000 10%, transparent 70%)', WebkitMaskImage: 'radial-gradient(ellipse 60% 60% at 50% 46%, #000 10%, transparent 70%)' }} />
      <div className="settle relative flex flex-col items-center px-6 text-center">
        <span className={cn('relative mt-[72px] inline-flex', groups.length > 0 ? 'mb-[84px] [@media(max-height:640px)]:mb-[72px] [@media(max-height:640px)]:mt-[56px]' : 'mb-[72px]')}>
          <Rings />
          <span
            aria-hidden="true"
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-md bg-surface-2 text-fg-1 shadow-[inset_0_0_0_1px_var(--rule-2),inset_0_1px_0_rgba(255,255,255,0.08),0_12px_28px_-12px_rgba(0,0,0,0.9)]"
          >
            <MailOpen size={18} strokeWidth={1.8} />
          </span>
        </span>
        {/* With no offer in the view there is nothing to select; the list pane says so. */}
        {groups.length > 0 ? <p className="m-0 text-h3 text-fg-1">{copy.noSelection}</p> : null}
        {groups.length > 0 ? (
          <p className="m-0 mt-1.5 flex flex-wrap items-baseline justify-center gap-x-2 text-label text-fg-3">
            {groups.map((group, i) => (
              <Fragment key={group.key}>
                {i > 0 ? <span aria-hidden="true">·</span> : null}
                <span className="whitespace-nowrap">
                  {/* Not a tween: the number changes in the same frame as the group count and the tab badge. */}
                  <PopCount value={group.offers.length} className="text-figure-sm text-fg-1" /> {copy.groups[group.key]}
                </span>
              </Fragment>
            ))}
          </p>
        ) : null}
      </div>
    </Surface>
  );
}
