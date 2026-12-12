import { useEffect, useRef, useState } from 'react';
import type { Offer } from '@shared/contracts';
import { allowedActions } from '@shared/offer-machine';
import { deliverableLabel, formatDate, relativeTime } from '@shared/format';
import { pageTop } from '@/lib';
import { Avatar, Button, Money, SignTick, StatusPill } from '@/ui';
import { copy } from './copy';
import { PlanStep } from './PlanStep';

export interface TrackerRowProps {
  offer: Offer;
  pending: boolean;
  onAction: (offerId: string, type: 'accept' | 'decline') => void;
  /** The row was not in the list when the page opened: it announces itself once. */
  arrived?: boolean;
}

/** The columns of a row and of the heads above the list: who, status, amount. */
export const TRACKER_COLS = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[minmax(0,1fr)_252px_84px]';

/** The note of the latest countered or declined event, if it has one. */
function latestNote(offer: Offer): string | null {
  const ev = [...offer.events].reverse().find((e) => e.type === 'countered' || e.type === 'declined');
  return ev?.note ?? null;
}

/** One offer: who, what, status, amount. A countered offer carries the two legal buttons. */
export function TrackerRow({ offer, pending, onAction, arrived = false }: TrackerRowProps) {
  const actions = allowedActions(offer, 'brand');
  const note = latestNote(offer);
  const who = offer.creator.manager?.name ?? offer.creator.name;
  // A counter the brand then declined keeps its line, without the buttons: the amount in the row is
  // the counter, and the line says so beside the brand's own offer.
  const counterLine = offer.status === 'countered' || (offer.status === 'declined' && offer.proposedPriceCents !== offer.currentPriceCents);

  // What happened while the row was on screen: each status change replays the wash, and the
  // change to accepted is signed (a gold band once, a tick that draws itself).
  const [seen, setSeen] = useState(offer.status);
  const [changes, setChanges] = useState(arrived ? 1 : 0);
  const [signed, setSigned] = useState(false);
  if (seen !== offer.status) {
    setSeen(offer.status);
    setChanges(changes + 1);
    setSigned(offer.status === 'accepted');
  }

  // A row that changes outside the window is brought into view once per change, its counter line and
  // buttons included: under the top bar or above the foot, whichever is nearer. A jump under reduced motion.
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = row.current;
    if (changes === 0 || !el) return;
    const rect = el.getBoundingClientRect();
    if (rect.top >= pageTop() && rect.bottom <= window.innerHeight - 8) return;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [changes]);

  return (
    <li ref={row} className="relative scroll-mb-4 scroll-mt-[calc(var(--nav-h)_+_16px)] px-4 py-3">
      {changes > 0 ? <span key={changes} aria-hidden="true" className="row-in pointer-events-none inset-0" style={{ position: 'absolute' }} /> : null}
      {signed ? <span aria-hidden="true" className="sign" /> : null}
      <div className={`relative ${TRACKER_COLS}`}>
        {/* Under 560 px the amount stands beside the name and the status takes the row under them: a long pill ran into the amount. */}
        <div className="flex min-w-0 items-center gap-3">
          <Avatar id={offer.creator.id} name={offer.creator.name} size="sm" ring="example" />
          <div className="flex min-w-0 flex-col">
            <span className="flex min-w-0 items-center gap-1.5 text-h3 text-fg-1">
              <span className="truncate">{offer.creator.name}</span>
              {signed ? <SignTick className="text-state-ok" /> : null}
            </span>
            <span className="truncate text-label text-fg-3">
              {deliverableLabel(offer.deliverable.type, offer.deliverable.qty)} · {copy.due} {formatDate(offer.dueDate)}
            </span>
          </div>
        </div>
        <span className="flex flex-wrap items-center gap-2 max-sm:col-span-2 max-sm:row-start-2 max-sm:pl-11">
          <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="brand" counterpart={offer.creator.manager ? 'manager' : 'creator'} />
          {/* The next step, once the offer is accepted: the content plan, or the preview when one is shared. */}
          <PlanStep offer={offer} />
        </span>
        {/* The amount, and under it when the offer last changed: the first column keeps room for what and when due. */}
        <span className="flex flex-col items-end max-sm:col-start-2 max-sm:row-start-1">
          <Money cents={offer.currentPriceCents} size="md" countUp className="text-right" />
          <span className="whitespace-nowrap text-[12px] font-[420] leading-4 text-fg-3">{relativeTime(offer.updatedAt)}</span>
        </span>
      </div>
      {counterLine ? (
        <div className="rise relative mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-2 pl-11 text-label text-fg-2">
          <span>{copy.countered(who)}</span>
          <Money cents={offer.currentPriceCents} size="md" />
          <Money cents={offer.proposedPriceCents} size="sm" strike />
          <span className="ml-auto flex items-center gap-2">
            {actions.includes('accept') ? (
              <Button size="sm" disabled={pending} onClick={() => onAction(offer.id, 'accept')}>
                {copy.accept} <Money cents={offer.currentPriceCents} size="sm" className="![color:inherit]" />
              </Button>
            ) : null}
            {actions.includes('decline') ? (
              <Button size="sm" variant="ghost" disabled={pending} onClick={() => onAction(offer.id, 'decline')}>
                {copy.decline}
              </Button>
            ) : null}
          </span>
        </div>
      ) : null}
      {note ? <p className="relative m-0 mt-2 pl-11 text-label text-fg-3">{`${who}: "${note}"`}</p> : null}
    </li>
  );
}
