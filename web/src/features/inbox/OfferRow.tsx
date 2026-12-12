import type { ReactNode } from 'react';
import type { Offer } from '@shared/contracts';
import { deliverableLabel, relativeTime } from '@shared/format';
import { cn } from '@/lib';
import { AiMark, Avatar, Money, StatusPill, Surface } from '@/ui';
import { copy } from './copy';

export interface OfferRowProps {
  offer: Offer;
  /** The offer arrived while the viewer was watching: rise in once, pill "Live". */
  fresh?: boolean;
  /** The offer open in the detail pane. */
  selected?: boolean;
  /** The 360 px list pane beside the detail: no reason, amount above the pill. */
  compact?: boolean;
  /** Wraps the row in its link; absent while there is nowhere to go. */
  wrap?: (row: ReactNode) => ReactNode;
}

/**
 * One offer in the inbox list: no gold. From 560 px the amount and the pill sit in fixed columns,
 * so amounts share a right edge down the list. The time has its own column from 860 px and the
 * reason from 1150 px, where it has at least 320 px.
 */
export function OfferRow({ offer, fresh = false, selected = false, compact = false, wrap }: OfferRowProps) {
  const deliverable = deliverableLabel(offer.deliverable.type, offer.deliverable.qty);
  const time = relativeTime(offer.createdAt);
  const unread = offer.status === 'sent';

  const row = (
    <Surface
      level={1}
      padding="none"
      interactive={wrap !== undefined}
      selected={selected}
      className="flex min-h-[72px] items-center gap-3 py-2 pl-2 pr-4"
    >
      <span className="flex w-2 shrink-0 justify-center">
        {unread ? <span role="img" aria-label={copy.unread} className="h-2 w-2 rounded-full bg-fg-1" /> : null}
      </span>
      <Avatar id={offer.creator.id} name={offer.creator.name} ring="example" />
      <span className={cn('flex min-w-0 flex-1 flex-col', !compact && 'lg:w-64 lg:flex-none')}>
        <span className="truncate text-h3 text-fg-1">{offer.creator.name}</span>
        {compact ? (
          // Two short lines, so neither the brand nor the deliverable is cut in the narrow pane.
          <>
            <span className="truncate text-label text-fg-3">{offer.brand.name}</span>
            <span className="truncate text-label text-fg-3">{deliverable}</span>
          </>
        ) : (
          <span className="truncate text-label text-fg-3">
            {offer.brand.name} · {deliverable}
            <span className="md:hidden"> · {time}</span>
          </span>
        )}
      </span>
      {compact ? null : (
        <span className="hidden min-w-0 flex-1 truncate text-body text-fg-2 lg:block" title={offer.fit.reason}>
          <AiMark source={offer.fit.reasonSource}>{offer.fit.reason}</AiMark>
        </span>
      )}
      <span className={cn('flex shrink-0 flex-col items-end gap-1', !compact && 'sm:flex-row sm:items-center sm:gap-4')}>
        <Money cents={offer.currentPriceCents} size="md" className={cn(!compact && 'sm:w-24 sm:text-right')} />
        <span className={cn('flex', !compact && 'sm:w-[8.75rem] sm:justify-start')}>
          <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" live={fresh} size="sm" />
        </span>
        {compact ? null : <span className="hidden w-[5.5rem] whitespace-nowrap text-right text-label text-fg-3 md:inline">{time}</span>}
      </span>
    </Surface>
  );

  return <li className={cn('list-none', fresh && 'anim-rise-in')}>{wrap ? wrap(row) : row}</li>;
}
