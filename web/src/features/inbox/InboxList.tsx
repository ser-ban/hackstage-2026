import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import type { Meta, OffersResponse } from '@shared/contracts';
import type { ClientError } from '@/lib';
import { Banner, EmptyState, ErrorState, Skeleton, Tabs } from '@/ui';
import { copy } from './copy';
import { OfferRow } from './OfferRow';
import { groupOffers, type InboxView } from './view';

export interface InboxListProps {
  view: InboxView;
  onViewChange: (view: InboxView) => void;
  meta: UseQueryResult<Meta, ClientError>;
  offers: UseQueryResult<OffersResponse, ClientError>;
  /** Offers waiting for an answer, per view; shown on the tabs when above zero. */
  counts?: Record<InboxView, number>;
  /** Ids from `useNewOfferIds`: these rows play the arrival. */
  freshIds: ReadonlySet<string>;
  /** The offer open in the detail pane, if any. */
  selectedId?: string;
  /** The 360 px pane beside the detail. */
  compact?: boolean;
  /** Wraps a row in its link. */
  wrapRow?: (offerId: string, row: ReactNode) => ReactNode;
}

function RowSkeletons() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      <Skeleton shape="block" height={72} />
      <Skeleton shape="block" height={72} />
      <Skeleton shape="block" height={72} />
    </div>
  );
}

/** The three inbox views are this one component; `view` is the tab, the `?view=` value and the filter. */
export function InboxList({ view, onViewChange, meta, offers, counts, freshIds, selectedId, compact = false, wrapRow }: InboxListProps) {
  const managers = meta.data?.managers;

  if (managers === undefined) {
    if (meta.isError) return <ErrorState onRetry={() => void meta.refetch()} />;
    return (
      <div className="flex flex-col gap-6">
        <Skeleton shape="block" height={44} />
        <RowSkeletons />
      </div>
    );
  }

  const count = (v: InboxView) => (counts && counts[v] > 0 ? counts[v] : undefined);
  const items = [
    ...managers.map((m) => ({ value: m.id as string, label: m.name, count: count(m.id) })),
    { value: 'independent', label: copy.tabIndependents, count: count('independent') },
  ];
  const manager = managers.find((m) => m.id === view);

  // While another view's list is still on screen as a placeholder, show the skeleton, not the wrong offers.
  const list = offers.isPlaceholderData ? undefined : offers.data?.offers;

  let body: ReactNode;
  if (list === undefined) {
    body = offers.isError ? <ErrorState onRetry={() => void offers.refetch()} /> : <RowSkeletons />;
  } else if (list.length === 0) {
    body = <EmptyState title={copy.empty} />;
  } else {
    body = (
      <div className="flex flex-col gap-8">
        {groupOffers(list).map((group) => (
          <section key={group.key} aria-labelledby={`inbox-group-${group.key}`}>
            <h2 id={`inbox-group-${group.key}`} className="m-0 mb-3 text-label text-fg-3">
              {copy.groups[group.key]}
            </h2>
            <ul className="m-0 flex flex-col gap-3 p-0">
              {group.offers.map((offer) => (
                <OfferRow
                  key={offer.id}
                  offer={offer}
                  fresh={freshIds.has(offer.id)}
                  selected={offer.id === selectedId}
                  compact={compact}
                  wrap={wrapRow ? (row) => wrapRow(offer.id, row) : undefined}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Tabs value={view} onChange={(value) => onViewChange(value as InboxView)} items={items} />
      {manager ? (
        <h1 className={compact ? 'm-0 text-body text-fg-2' : 'm-0 text-h2 text-fg-1'}>
          {copy.managerHeader(manager.name, manager.rosterByKind)}
        </h1>
      ) : (
        <>
          <h1 className="sr-only">{copy.tabIndependents}</h1>
          <Banner tone="info">{copy.independentsNote}</Banner>
        </>
      )}
      {body}
    </div>
  );
}
