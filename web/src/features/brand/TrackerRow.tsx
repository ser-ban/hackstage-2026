import type { Offer } from '@shared/contracts';
import { allowedActions } from '@shared/offer-machine';
import { deliverableLabel, formatDate, relativeTime } from '@shared/format';
import { ContentEntry } from '@/app';
import { Avatar, Button, Money, StatusPill, Surface } from '@/ui';
import { copy } from './copy';

export interface TrackerRowProps {
  offer: Offer;
  pending: boolean;
  onAction: (offerId: string, type: 'accept' | 'decline') => void;
}

/** One offer: who, what, amount, status. A countered offer carries the two legal buttons. */
export function TrackerRow({ offer, pending, onAction }: TrackerRowProps) {
  const actions = allowedActions(offer, 'brand');
  const who = offer.creator.manager?.name ?? offer.creator.name;
  // REQ-lead-20: the note of the latest counter or decline, written by the manager or the creator.
  const last = [...offer.events].reverse().find((e) => e.type === 'countered' || e.type === 'declined');
  const showNote = last?.note && last.actor !== 'brand' ? last.note : null;
  return (
    <Surface level={1} padding="sm" className="flex flex-col gap-3 px-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Avatar id={offer.creator.id} name={offer.creator.name} size="md" ring="example" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-body-lg text-fg-1">{offer.creator.name}</span>
          <span className="text-body text-fg-3">
            {deliverableLabel(offer.deliverable.type, offer.deliverable.qty)} · {copy.due} {formatDate(offer.dueDate)} ·{' '}
            {relativeTime(offer.updatedAt)}
          </span>
        </div>
        <Money cents={offer.currentPriceCents} size="md" />
        <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="brand" />
      </div>
      {offer.status === 'countered' ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-body-lg text-fg-1">
          <span>{copy.countered(who)}</span>
          <Money cents={offer.currentPriceCents} size="md" />
          <Money cents={offer.proposedPriceCents} size="sm" strike />
          {actions.includes('accept') ? (
            <Button disabled={pending} onClick={() => onAction(offer.id, 'accept')}>
              {copy.accept} <Money cents={offer.currentPriceCents} size="sm" className="![color:inherit]" />
            </Button>
          ) : null}
          {actions.includes('decline') ? (
            <Button variant="ghost" disabled={pending} onClick={() => onAction(offer.id, 'decline')}>
              {copy.decline}
            </Button>
          ) : null}
        </div>
      ) : null}
      {showNote ? (
        <p className="m-0 text-body text-fg-3">
          {copy.noteFrom(who)} “{showNote}”
        </p>
      ) : null}
      {offer.status === 'accepted' ? (
        <div>
          <ContentEntry offerId={offer.id} viewer="brand" />
        </div>
      ) : null}
    </Surface>
  );
}
