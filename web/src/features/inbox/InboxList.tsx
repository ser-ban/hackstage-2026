import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Inbox, Info } from 'lucide-react';
import type { Meta, Offer, OffersResponse } from '@shared/contracts';
import { cn, type ClientError } from '@/lib';
import { EmptyState, ErrorState, Skeleton, Surface, Tabs } from '@/ui';
import { copy } from './copy';
import { OfferRow } from './OfferRow';
import { groupOffers, type InboxView } from './view';

export interface InboxHeaderProps {
  view: InboxView;
  onViewChange: (view: InboxView) => void;
  managers: Meta['managers'];
  /** Offers waiting for an answer, per view; shown on the tabs when above zero. */
  counts?: Record<InboxView, number>;
  className?: string;
}

/** Whose inbox: the three views as tabs, and the roster line of the open one as a quiet label. */
export function InboxHeader({ view, onViewChange, managers, counts, className }: InboxHeaderProps) {
  const count = (v: InboxView) => (counts && counts[v] > 0 ? counts[v] : undefined);
  const items = [
    ...managers.map((m) => ({ value: m.id as string, label: m.name, count: count(m.id) })),
    { value: 'independent', label: copy.tabIndependents, count: count('independent') },
  ];
  const manager = managers.find((m) => m.id === view);
  return (
    // From 1150 px the roster line shares the tabs' row and the hairline runs under both.
    <div className={cn('flex shrink-0 flex-col gap-2.5 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:border-b lg:border-rule-1', className)}>
      <Tabs value={view} onChange={(value) => onViewChange(value as InboxView)} items={items} popCounts className="shrink-0 lg:-mb-px lg:shadow-none" />
      {manager ? (
        <h1 key={view} className="rise m-0 min-w-0 text-label text-fg-3 lg:truncate lg:pb-[11px]">
          {copy.managerHeader(manager.name, manager.rosterByKind)}
        </h1>
      ) : (
        <>
          <h1 className="sr-only">{copy.tabIndependents}</h1>
          <p key={view} role="status" className="rise m-0 flex min-w-0 items-start gap-1.5 text-label text-fg-3 lg:pb-[11px]" title={copy.independentsNote}>
            <Info aria-hidden="true" size={13} className="mt-[2.5px] shrink-0" />
            <span className="min-w-0 lg:truncate">{copy.independentsNote}</span>
          </p>
        </>
      )}
    </div>
  );
}

/** A count that pops when it changes while it is on screen; the first one is simply there. */
function PopCount({ value }: { value: number }) {
  const first = useRef(value);
  const changed = useRef(false);
  if (value !== first.current) changed.current = true;
  return (
    <span key={value} className={cn('figure inline-block text-[11px] font-[560] leading-[14px] text-fg-3', changed.current && 'pop')}>
      {value}
    </span>
  );
}

/** The list while it loads: a group overline and three rows. */
export function RowSkeletons() {
  return (
    <div className="divide-y divide-rule-1" aria-hidden="true">
      <div className="flex h-8 items-center px-4">
        <Skeleton width={56} height={8} />
      </div>
      {[148, 112, 132].map((w) => (
        <div key={w} className="flex min-h-[56px] items-center gap-3 px-4">
          <Skeleton shape="circle" width={32} className="shrink-0" />
          <span className="flex flex-1 flex-col gap-2">
            <Skeleton width={w} height={10} />
            <Skeleton width={w + 36} height={8} />
          </span>
          <span className="flex flex-col items-end gap-2">
            <Skeleton width={48} height={10} />
            <Skeleton width={64} height={8} />
          </span>
        </div>
      ))}
    </div>
  );
}

export interface InboxListProps {
  view: InboxView;
  offers: UseQueryResult<OffersResponse, ClientError>;
  /** Ids from `useNewOfferIds`: these rows play the arrival. */
  freshIds: ReadonlySet<string>;
  /** Ids from `useStatusChanges`: these rows changed while the viewer watched. */
  changes: ReadonlyMap<string, Offer['status']>;
  /** The offer open in the detail pane, if any. */
  selectedId?: string;
  className?: string;
}

const GLIDE = { type: 'tween', duration: 0.32, ease: [0.16, 1, 0.3, 1] } as const;

/**
 * The offers of one view as one panel: a group per state under a sticky overline, hairlines between
 * rows, its own scroll. The three inbox views are this one component; `view` is the filter.
 */
export function InboxList({ view, offers, freshIds, changes, selectedId, className }: InboxListProps) {
  // While another view's list is still on screen as a placeholder, show the skeleton, not the wrong offers.
  const list = offers.isPlaceholderData ? undefined : offers.data?.offers;

  let body: ReactNode;
  if (list === undefined) {
    body = offers.isError ? (
      <div className="flex flex-1 items-center justify-center p-6">
        <ErrorState onRetry={() => void offers.refetch()} />
      </div>
    ) : (
      <RowSkeletons />
    );
  } else if (list.length === 0) {
    body = (
      <div className="flex flex-1 items-center justify-center px-6 py-10">
        <EmptyState icon={<Inbox aria-hidden="true" />} title={copy.empty} className="rise max-w-[30ch] items-center py-0 text-center" />
      </div>
    );
  } else {
    body = <Groups key={view} list={list} freshIds={freshIds} changes={changes} selectedId={selectedId} />;
  }

  return (
    <Surface level={1} padding="none" className={cn('flex min-h-0 flex-col overflow-hidden', className)}>
      {body}
    </Surface>
  );
}

function Groups({ list, freshIds, changes, selectedId }: { list: Offer[] } & Pick<InboxListProps, 'freshIds' | 'changes' | 'selectedId'>) {
  const reduced = useReducedMotion();
  // The rows that are there when the view opens settle in order; a row that comes later announces itself instead.
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setEntering(false), 700);
    return () => clearTimeout(t);
  }, []);

  let place = 0;
  return (
    <motion.div layoutScroll className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
      <LayoutGroup id="inbox-list">
        {groupOffers(list).map((group, index) => (
          <motion.section key={group.key} layout={reduced ? false : 'position'} transition={GLIDE} aria-labelledby={`inbox-group-${group.key}`}>
            <div
              className={cn(
                'sticky top-0 z-[2] flex h-8 items-center justify-between gap-3 border-b border-rule-1 bg-surface-1 px-4',
                index > 0 && 'border-t',
              )}
            >
              <h2 id={`inbox-group-${group.key}`} className="m-0 text-micro text-fg-3">
                {copy.groups[group.key]}
              </h2>
              <PopCount value={group.offers.length} />
            </div>
            <ul className="m-0 divide-y divide-rule-1 p-0">
              {group.offers.map((offer) => (
                <OfferRow
                  key={offer.id}
                  offer={offer}
                  fresh={freshIds.has(offer.id)}
                  changedTo={changes.get(offer.id)}
                  selected={offer.id === selectedId}
                  settleAt={entering ? place++ : undefined}
                />
              ))}
            </ul>
          </motion.section>
        ))}
      </LayoutGroup>
    </motion.div>
  );
}
