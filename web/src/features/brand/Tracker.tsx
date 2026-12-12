import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDeal, useOfferAction, useOffers } from '@/lib';
import { Button, Dialog, EmptyState, ErrorState, Money, Skeleton, toast } from '@/ui';
import { copy } from './copy';
import { TrackerRow } from './TrackerRow';

export const TRACKER_HEADING_ID = 'brand-offers-heading';

export interface TrackerProps {
  campaignId: string;
  /** The tracker-only view: loading, error and empty are rendered here, with a heading. */
  standalone?: boolean;
}

/** A4: offers of one campaign from useOffers, the budget line from useDeal, the summary link. */
export function Tracker({ campaignId, standalone = false }: TrackerProps) {
  const offers = useOffers({ campaignId });
  const deal = useDeal(campaignId);
  const action = useOfferAction();
  // Newest first by creation, so a row never moves when an offer is viewed or answered (REQ-lead-22a).
  const rows = offers.data?.offers.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // Declining a counter ends the offer, so it is confirmed first, as in the inbox (REQ-lead-22c).
  const [confirmDecline, setConfirmDecline] = useState<string | null>(null);

  const run = (offerId: string, type: 'accept' | 'decline') =>
    action.mutate(
      { offerId, actor: 'brand', type },
      {
        onSuccess: () => setConfirmDecline(null),
        onError: () => toast({ title: copy.actionError, tone: 'error' }),
      },
    );
  const act = (offerId: string, type: 'accept' | 'decline') => (type === 'decline' ? setConfirmDecline(offerId) : run(offerId, type));

  if (rows === undefined) {
    if (offers.isError) return <ErrorState title={copy.offersError} onRetry={() => void offers.refetch()} />;
    return standalone ? (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} shape="block" height={64} />
        ))}
      </div>
    ) : null;
  }
  if (rows.length === 0) {
    return standalone ? (
      <EmptyState
        title={copy.otherBrowser}
        action={
          <Button asChild variant="ghost">
            <Link to="/brand">{copy.newBrief}</Link>
          </Button>
        }
      />
    ) : null;
  }

  const totals = deal.data && deal.data.state !== 'empty' ? deal.data.totals : null;
  const anyAccepted = rows.some((o) => o.status === 'accepted');
  return (
    <section className="flex flex-col gap-3">
      {standalone ? null : (
        <h2 id={TRACKER_HEADING_ID} tabIndex={-1} className="m-0 text-h2 text-fg-1 outline-none">
          {copy.offersHeading}
        </h2>
      )}
      {offers.isError ? <ErrorState compact title={copy.offersError} onRetry={() => void offers.refetch()} /> : null}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {totals && totals.budgetCents !== null && totals.budgetLeftCents !== null ? (
          <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-body-lg text-fg-2">
            <Money cents={totals.budgetUsedCents} size="lg" />
            <span>{copy.budgetOf}</span>
            <Money cents={totals.budgetCents} size="lg" />
            <span>{copy.budgetUsed}</span>
            <Money cents={totals.budgetLeftCents} size="lg" />
            <span>{copy.budgetLeft}</span>
          </p>
        ) : (
          <span />
        )}
        {anyAccepted ? (
          <Button asChild variant="ghost" size="sm">
            <Link to={`/brand/c/${encodeURIComponent(campaignId)}/summary`}>{copy.summary}</Link>
          </Button>
        ) : null}
      </div>
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map((o) => (
          <li key={o.id}>
            <TrackerRow offer={o} pending={action.isPending && action.variables?.offerId === o.id} onAction={act} />
          </li>
        ))}
      </ul>
      <Dialog
        open={confirmDecline !== null}
        onOpenChange={(open) => {
          if (!open && !action.isPending) setConfirmDecline(null);
        }}
        title={copy.declineDialog.title}
        description={copy.declineDialog.body}
        footer={
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="ghost" disabled={action.isPending} onClick={() => setConfirmDecline(null)}>
              {copy.declineDialog.keep}
            </Button>
            <Button
              variant="danger"
              loading={action.isPending}
              onClick={() => (confirmDecline === null ? undefined : run(confirmDecline, 'decline'))}
            >
              {copy.declineDialog.confirm}
            </Button>
          </div>
        }
      />
    </section>
  );
}
