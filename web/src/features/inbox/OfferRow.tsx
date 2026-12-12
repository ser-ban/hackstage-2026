import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import type { Offer } from '@shared/contracts';
import { deliverableLabel, relativeTime } from '@shared/format';
import { cn } from '@/lib';
import { Avatar, Money, StatusPill, usePointerLight } from '@/ui';
import { copy } from './copy';
import { offerPath } from './view';

export interface OfferRowProps {
  offer: Offer;
  /** The offer arrived while the viewer was watching: the row rises in under a violet wash, pill "Live". */
  fresh?: boolean;
  /** The status the offer just moved to while the viewer was watching: the wash again, and a gold sweep on "accepted". */
  changedTo?: Offer['status'];
  /** The offer open in the detail pane. */
  selected?: boolean;
  /** Part of a list that is just appearing: the row settles in at this place in the order. */
  settleAt?: number;
}

/** How a row travels when the list reorders: 320 ms, the stage easing. */
const GLIDE = { type: 'tween', duration: 0.32, ease: [0.16, 1, 0.3, 1] } as const;
export const STILL_PILL = '[&>[data-status]]:![animation:none]';
const BAR = { type: 'tween', duration: 0.26, ease: [0.16, 1, 0.3, 1] } as const;

/**
 * One offer in the inbox list, 56 px: the name and the brand over the deliverable, the amount over
 * the status, both right-aligned so they share an edge down the list. No gold. The open offer
 * carries a 2 px violet bar on its left and a one-step-up fill; the bar slides between rows.
 */
export function OfferRow({ offer, fresh = false, changedTo, selected = false, settleAt }: OfferRowProps) {
  const reduced = useReducedMotion();
  const light = usePointerLight<HTMLAnchorElement>();
  const deliverable = deliverableLabel(offer.deliverable.type, offer.deliverable.qty);
  const time = relativeTime(offer.createdAt);
  const unread = offer.status === 'sent';
  const closed = offer.status === 'declined';

  return (
    <motion.li
      // The row keeps its identity across groups, so an accepted offer travels from "New" to "Accepted".
      layout={reduced ? false : 'position'}
      layoutId={reduced ? undefined : `inbox-row-${offer.id}`}
      transition={GLIDE}
      className={cn('list-none', fresh ? 'rise' : settleAt !== undefined && 'settle-item')}
      // An arriving row waits 120 ms, until the rows under it have started to make room.
      style={fresh ? { animationDelay: '120ms' } : settleAt !== undefined ? ({ '--i': settleAt } as CSSProperties) : undefined}
    >
      <Link
        to={offerPath(offer.id)}
        // From 900 px the pane has no room for the time, so the row carries it as its title (02, B0).
        title={time}
        aria-current={selected ? 'page' : undefined}
        data-selected={selected || undefined}
        className={cn(
          'light-card relative flex min-h-[56px] items-center gap-3 py-2.5 pl-4 pr-3.5 text-inherit no-underline outline-offset-[-2px]',
          'transition-colors duration-press ease-stage',
          selected ? 'bg-tint-2' : 'hover:bg-tint-1 active:bg-tint-2',
          (fresh || changedTo !== undefined) && 'row-in',
        )}
        {...light}
      >
        {selected ? (
          <motion.span
            layoutId={reduced ? undefined : 'inbox-selected'}
            transition={BAR}
            aria-hidden="true"
            className="absolute inset-y-2 left-0 w-[2px] rounded-r-full bg-match"
          />
        ) : null}
        {changedTo === 'accepted' ? <span aria-hidden="true" className="sign" /> : null}
        <Avatar id={offer.creator.id} name={offer.creator.name} size="sm" ring="example" />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          {/* The name and who sent the offer on one line: the name never gives way, the brand does. */}
          <span className="flex items-center gap-3">
            <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
              {unread ? <span role="img" aria-label={copy.unread} className="h-1.5 w-1.5 shrink-0 self-center rounded-full bg-fg-1" /> : null}
              <span className={cn('max-w-[72%] shrink-0 truncate text-h3', closed ? 'text-fg-2' : 'text-fg-1', !unread && 'font-[540]')}>{offer.creator.name}</span>
              <span aria-hidden="true" className="text-label text-fg-4">
                ·
              </span>
              <span className="min-w-0 truncate text-label text-fg-3">{offer.brand.name}</span>
            </span>
            <Money cents={offer.currentPriceCents} size="md" tone={closed ? 'muted' : 'plain'} className="shrink-0" />
          </span>
          <span className="flex items-center gap-3">
            <span className="min-w-0 flex-1 truncate text-label text-fg-3">
              {deliverable}
              {/* Beside the detail pane the row has no room for the time; alone on a narrow screen it has. */}
              <span className="min-[900px]:hidden"> · {time}</span>
            </span>
            {/*
              The pill's own pop also runs on its first re-render after it appears, which blinks every
              pill a second after the list opens. Here the row says when a status changed: then the
              pill pops as the row lands, otherwise it stays still.
            */}
            <span className={cn('inline-flex shrink-0', changedTo !== undefined ? 'pop' : STILL_PILL)}>
              <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" live={fresh} size="sm" />
            </span>
          </span>
        </span>
      </Link>
    </motion.li>
  );
}
