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
  /** The offer arrived while the viewer was watching: the rows below glide away from over it, it shows a violet wash, pill "Live". */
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
/** An arriving row: the last 6 px into place, 320 ms, no fade. */
const ARRIVE = '[animation:ui-settle-solid_320ms_var(--ease-stage)_backwards] motion-reduce:[animation:none]';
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
      // The row has the panel's own fill, so the rows that glide down to make room uncover an arriving
      // row instead of leaving a gap: its text is there from the first frame, under the wash, and it
      // only eases its last pixels into place. It never fades in.
      className={cn('list-none bg-surface-1', fresh ? ARRIVE : settleAt !== undefined && 'settle-item')}
      style={!fresh && settleAt !== undefined ? ({ '--i': settleAt } as CSSProperties) : undefined}
    >
      <Link
        to={offerPath(offer.id)}
        // The row always carries the time as its title (02, B0); it also shows it when the second line has room.
        title={time}
        aria-current={selected ? 'page' : undefined}
        data-selected={selected || undefined}
        className={cn(
          'light-card relative flex min-h-[56px] items-center gap-2.5 px-3 py-2.5 text-inherit no-underline outline-offset-[-2px] min-[1100px]:gap-3 min-[1100px]:pl-4 min-[1100px]:pr-3.5',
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
          <span className="flex items-center gap-2 min-[1100px]:gap-3">
            {/*
              One line high and clipped: when the deliverable and the time do not both fit, the time
              wraps to a second line that is not shown. Rows of one creator are told apart by it.
            */}
            <span className="flex h-[18px] min-w-0 flex-1 flex-wrap gap-x-1 overflow-hidden text-label text-fg-3">
              <span className="max-w-full truncate">{deliverable}</span>
              <span className="whitespace-nowrap">· {time}</span>
            </span>
            {/* A row that lands in another group is a new element, so its pill would not pop on its own. */}
            <span className={cn('inline-flex shrink-0', changedTo !== undefined && 'pop')}>
              <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" live={fresh} size="sm" />
            </span>
          </span>
        </span>
      </Link>
    </motion.li>
  );
}
