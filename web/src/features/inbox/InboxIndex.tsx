import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { ArrowLeftRight, Check, ChevronDown, ChevronRight, X } from 'lucide-react';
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
  /** Offers waiting for an answer, per point of view: the number after its name in "Who are you?". */
  counts?: Record<InboxView, number>;
  offers: UseQueryResult<OffersResponse, ClientError>;
  /** Ids from `useNewOfferIds`: these rows arrived while the viewer watched. */
  freshIds: ReadonlySet<string>;
  filter: ListFilter;
  onFilterChange: (filter: ListFilter) => void;
}

const CHIP_ICON = { waiting: ArrowLeftRight, accepted: Check, declined: X } as const;

interface Pov {
  value: InboxView;
  label: string;
  /** What the avatar is drawn from: a manager's name, as in the top bar. */
  avatarId: string;
}

/**
 * "Who are you?": the small control that sets whose inbox this is. A button that names the point
 * of view in use; it opens a short list of the three, each with the number of offers waiting for
 * an answer. Escape, a click outside or focus leaving closes it.
 */
function PovPicker({ view, onViewChange, povs, counts }: { view: InboxView; onViewChange: (view: InboxView) => void; povs: Pov[]; counts?: Record<InboxView, number> }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const current = povs.find((p) => p.value === view) ?? povs[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrap}
      className="inbox-pov"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <span id={`${id}-label`} className="inbox-pov-label">
        {copy.whoAreYou}
      </span>
      <button
        ref={button}
        type="button"
        className="inbox-pov-button"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-labelledby={`${id}-label ${id}-value`}
        onClick={() => setOpen((was) => !was)}
      >
        <span aria-hidden="true" className="inbox-pov-avatar">
          <Avatar id={current.avatarId} name={current.label} size={28} />
        </span>
        <span id={`${id}-value`} className="inbox-pov-name">
          {current.label}
        </span>
        <ChevronDown aria-hidden="true" size={16} className="inbox-pov-chevron" />
      </button>
      {open ? (
        <div id={`${id}-list`} role="group" aria-labelledby={`${id}-label`} className="inbox-pov-list rise">
          {povs.map((pov) => (
            <button
              key={pov.value}
              type="button"
              aria-pressed={pov.value === view}
              className="inbox-pov-option"
              onClick={() => {
                setOpen(false);
                button.current?.focus();
                onViewChange(pov.value);
              }}
            >
              <span aria-hidden="true" className="inbox-pov-avatar">
                <Avatar id={pov.avatarId} name={pov.label} size={28} />
              </span>
              <span className="inbox-pov-name">{pov.label}</span>
              {counts ? <span className="inbox-count">{counts[pov.value]}</span> : null}
              <Check aria-hidden="true" size={16} className="inbox-pov-check" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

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
          <span className="inbox-row-top">
            <span className="inbox-row-name">{offer.creator.name}</span>
            {/* An offer that arrived while the list was open says so for ten seconds: a white dot and the
                word, as the status pill of the split list does (docs/07-design.md, "Inbox row"). */}
            {fresh ? (
              <span className="inbox-live">
                <span aria-hidden="true" className="inbox-live-dot">
                  <span className="anim-pulse-twice" />
                </span>
                {copy.live}
              </span>
            ) : null}
          </span>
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
        </div>
        <Skeleton width={248} height={44} />
      </div>
      <Skeleton width={360} height={14} />
      <RowsLoading />
    </div>
  );
}

/**
 * The inbox while no offer is open (docs/07-design.md section 9): the title, the small "Who are
 * you?" that sets the point of view, the status filter and one list of offers across the content
 * width.
 */
export function InboxIndex({ view, onViewChange, managers, counts, offers, freshIds, filter, onFilterChange }: InboxIndexProps) {
  const povs: Pov[] = [
    ...managers.map((m) => ({ value: m.id as InboxView, label: m.name, avatarId: m.name })),
    { value: 'independent', label: copy.tabIndependents, avatarId: 'independent' },
  ];
  // While another roster's list is still on screen as a placeholder, show the loading rows, not the wrong offers.
  const list = offers.isPlaceholderData ? undefined : offers.data?.offers;
  const totals = list ? filterCounts(list) : undefined;

  let body: ReactNode;
  if (list === undefined) {
    body = offers.isError ? (
      <div className="inbox-panel inbox-wait">
        <ErrorState title={copy.offersError} onRetry={() => void offers.refetch()} className="py-0" />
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
        </div>
        <PovPicker view={view} onViewChange={onViewChange} povs={povs} counts={counts} />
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
