import { deliverableLabel } from '@shared/format';
import { useOffers } from '@/lib';
import { EmptyState, ErrorState, Money, Skeleton, StatusPill, Surface } from '@/ui';
import { Link } from 'react-router-dom';
import { Button } from '@/ui';
import { copy } from './copy';

/** Tracker-only view of a campaign: the offers sent, polled. The full tracker (actions, totals) replaces it later. */
export function TrackerRows({ campaignId }: { campaignId: string }) {
  const offers = useOffers({ campaignId });
  const rows = offers.data?.offers;

  if (rows === undefined) {
    return offers.isError ? (
      <ErrorState title={copy.offersError} onRetry={() => void offers.refetch()} />
    ) : (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} shape="block" height={64} />
        ))}
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <EmptyState
        title={copy.otherBrowser}
        action={
          <Button asChild variant="ghost">
            <Link to="/brand">{copy.newBrief}</Link>
          </Button>
        }
      />
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {offers.isError ? <ErrorState compact title={copy.offersError} onRetry={() => void offers.refetch()} /> : null}
      <ul className="m-0 flex list-none flex-col gap-3 p-0">
        {rows.map((o) => (
          <li key={o.id}>
            <Surface level={1} padding="sm" className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <span className="min-w-0 flex-1 truncate text-body-lg text-fg-1">{o.creator.name}</span>
              <span className="text-body text-fg-2">{deliverableLabel(o.deliverable.type, o.deliverable.qty)}</span>
              <Money cents={o.currentPriceCents} size="md" />
              <StatusPill status={o.status} awaiting={o.awaiting} viewer="brand" />
            </Surface>
          </li>
        ))}
      </ul>
    </div>
  );
}
