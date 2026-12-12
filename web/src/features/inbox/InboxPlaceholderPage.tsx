import { useNewOfferIds, useOffers } from '@/lib';
import { Avatar, EmptyState, ErrorState, PageShell, Skeleton, StatusPill, Surface } from '@/ui';
import { copy } from './copy';

/** Placeholder for every inbox route: proves the offers poll end to end. Replaced by INBOX. */
export function InboxPlaceholderPage() {
  const offers = useOffers();
  const list = offers.data?.offers;
  const fresh = useNewOfferIds(list, 'all');
  return (
    <PageShell area="inbox">
      <h1 className="m-0 text-h1">{copy.placeholderTitle}</h1>
      <div className="mt-6 flex flex-col gap-3">
        {list === undefined && offers.isError ? (
          <ErrorState title={copy.placeholderError} onRetry={() => void offers.refetch()} />
        ) : list === undefined ? (
          <Skeleton shape="block" height={72} />
        ) : list.length === 0 ? (
          <EmptyState title={copy.placeholderEmpty} />
        ) : (
          list.map((offer) => (
            <Surface key={offer.id} level={1} padding="sm" className="flex items-center gap-3">
              <Avatar id={offer.creator.id} name={offer.creator.name} ring="example" />
              <span className="min-w-0 flex-1 truncate text-h3">{offer.creator.name}</span>
              <span className="hidden truncate text-body text-fg-3 sm:inline">{offer.brand.name}</span>
              <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" live={fresh.has(offer.id)} size="sm" />
            </Surface>
          ))
        )}
      </div>
    </PageShell>
  );
}
