import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { ArrowLeftRight, Check, ChevronRight, X } from 'lucide-react';
import type { Meta, Offer, OffersResponse } from '@shared/contracts';
import { deliverableLabel } from '@shared/format';
import { cn, type ClientError } from '@/lib';
import { Avatar, ErrorState, Money, Skeleton } from '@/ui';
import { copy } from './copy';
import { filterCounts, LIST_FILTERS, listRows, offerPath, type GroupKey, type InboxView, type ListFilter } from './view';
import './inbox-list.css';

export interface InboxIndexProps {
  view: InboxView;
  onViewChange: (view: InboxView) => void;
  managers: Meta['managers'];
  /** Offers waiting for an answer, per roster: the number after its name. */
  counts?: Record<InboxView, number>;
  offers: UseQueryResult<OffersResponse, ClientError>;
  /** Ids from `useNewOfferIds`: these rows arrived while the viewer watched. */
  freshIds: ReadonlySet<string>;
  filter: ListFilter;
  onFilterChange: (filter: ListFilter) => void;
}

const CHIP_ICON = { waiting: ArrowLeftRight, accepted: Check, declined: X } as const;

/** The status of a row: an icon and the word, never colour alone. */
function StatusChip({ group }: { group: GroupKey }) {
  const Icon = group === 'new' ? null : CHIP_ICON[group];
  return (
    <span className="inbox-chip" data-status={group}>
      {Icon ? <Icon aria-hidden="true" size={14} strokeWidth={2.4} /> : <span aria-hidden="true" className="inbox-chip-dot" />}
      {copy.chips[group]}
    </span>
  );
}

/** One offer: the whole row is the link that opens it. */
function InboxRow({ offer, group, fresh }: { offer: Offer; group: GroupKey; fresh: boolean }) {
  return (
    <li className={cn('inbox-item', fresh && 'rise')}>
      <Link to={offerPath(offer.id)} className="inbox-row" data-group={group}>
        <span aria-hidden="true" className="inbox-avatar">
          <Avatar id={offer.creator.id} name={offer.creator.name} size={44} />
        </span>
        <span className="inbox-row-text">
          <span className="inbox-row-name">{offer.creator.name}</span>
          <span className="inbox-row-sub">
            {offer.brand.name} · {deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}
          </span>
        </span>
        <span className="inbox-row-end">
          <span className="inbox-row-amount">
            <Money cents={offer.currentPriceCents} />
          </span>
          <span className="inbox-row-status">
            <StatusChip group={group} />
          </span>
        </span>
        <ChevronRight aria-hidden="true" size={18} className="inbox-row-chevron" />
      </Link>
    </li>
  );
}

/** Rows that stand in while the offers load. */
function RowsLoading() {
  return (
    <ul className="inbox-panel" aria-hidden="true">
      {[168, 124, 148].map((w) => (
        <li key={w} className="inbox-item">
          <span className="inbox-row pointer-events-none">
            <Skeleton shape="circle" width={44} className="shrink-0" />
            <span className="inbox-row-text">
              <Skeleton width={w} height={12} />
              <Skeleton width={w + 56} height={10} />
            </span>
            <Skeleton width={64} height={14} />
            <Skeleton width={92} height={24} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The page while the rosters themselves load. */
export function InboxIndexLoading() {
  return (
    <div className="inbox-page" aria-hidden="true">
      <div className="inbox-head">
        <div className="inbox-head-text">
          <Skeleton width={148} height={36} />
          <Skeleton width={320} height={12} className="mt-3" />
        </div>
        <Skeleton width={372} height={54} />
      </div>
      <Skeleton width={360} height={14} />
      <RowsLoading />
    </div>
  );
}

/**
 * The inbox while no offer is open (docs/07-design.md section 9): the title with the roster line,
 * the roster switcher, the status filter and one list of offers across the content width.
 */
export function InboxIndex({ view, onViewChange, managers, counts, offers, freshIds, filter, onFilterChange }: InboxIndexProps) {
  const rosters: { value: InboxView; label: string }[] = [
    ...managers.map((m) => ({ value: m.id as InboxView, label: m.name })),
    { value: 'independent', label: copy.tabIndependents },
  ];
  const manager = managers.find((m) => m.id === view);
  // While another roster's list is still on screen as a placeholder, show the loading rows, not the wrong offers.
  const list = offers.isPlaceholderData ? undefined : offers.data?.offers;
  const totals = list ? filterCounts(list) : undefined;

  let body: ReactNode;
  if (list === undefined) {
    body = offers.isError ? (
      <div className="inbox-panel inbox-wait">
        <ErrorState onRetry={() => void offers.refetch()} className="py-0" />
      </div>
    ) : (
      <RowsLoading />
    );
  } else {
    const rows = listRows(list, filter);
    body =
      rows.length === 0 ? (
        <p className="inbox-empty">{copy.emptyList}</p>
      ) : (
        <ul className="inbox-panel">
          {rows.map(({ offer, group }) => (
            <InboxRow key={offer.id} offer={offer} group={group} fresh={freshIds.has(offer.id)} />
          ))}
        </ul>
      );
  }

  return (
    <div className="inbox-page">
      <div className="inbox-head">
        <div className="inbox-head-text">
          <h1 className="inbox-title">{copy.title}</h1>
          <p className="inbox-roster-line">{manager ? copy.managerHeader(manager.name, manager.rosterByKind) : copy.independentsNote}</p>
        </div>
        <div role="group" aria-label={copy.rosterGroup} className="inbox-rosters">
          {rosters.map((roster) => (
            <button key={roster.value} type="button" aria-pressed={roster.value === view} className="inbox-roster" onClick={() => onViewChange(roster.value)}>
              {roster.label}
              {counts ? <span className="inbox-count">{counts[roster.value]}</span> : null}
            </button>
          ))}
        </div>
      </div>

      <div role="group" aria-label={copy.filterGroup} className="inbox-filters">
        {LIST_FILTERS.map((key) => (
          <button key={key} type="button" aria-pressed={key === filter} className="inbox-filter" onClick={() => onFilterChange(key)}>
            {copy.filters[key]}
            {totals ? <span className="inbox-count">{totals[key]}</span> : null}
          </button>
        ))}
      </div>

      {body}
    </div>
  );
}
