import { useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Send } from 'lucide-react';
import type { Offer } from '@shared/contracts';
import { useDeal, useOfferAction, useOffers } from '@/lib';
import { cn } from '@/lib/cn';
import { Button, Dialog, EmptyState, ErrorState, Meter, Money, Overline, Skeleton, Stagger, Surface, toast } from '@/ui';
import { formatEur } from '@shared/format';
import { copy as dealCopy } from '../deal/copy';
import { inboxPath } from '../inbox/view';
import { copy } from './copy';
import { TRACKER_COLS, TrackerRow } from './TrackerRow';

export const TRACKER_HEADING_ID = 'brand-offers-heading';

/** The panel an empty or failed page shows instead of its content: centred, with the dot grid, down to the fold. */
export const STATE_PANEL = 'relative flex min-h-[min(520px,calc(100vh-260px))] items-center justify-center overflow-hidden rounded-lg';

export interface TrackerProps {
  campaignId: string;
  /** The tracker-only view: loading, error and empty are rendered here, and the page carries the heading. */
  standalone?: boolean;
}

/** The link to the booking summary, as the foot bar of a panel. */
function SummaryLink({ campaignId }: { campaignId: string }) {
  return (
    <Link
      to={`/brand/c/${encodeURIComponent(campaignId)}/summary`}
      className="press group flex h-10 items-center justify-between rounded-b-md border-t border-rule-1 px-4 text-[13px] font-[560] leading-[18px] text-fg-2 no-underline hover:bg-tint-1 hover:text-fg-1"
    >
      {copy.summary}
      <ArrowRight aria-hidden="true" size={14} className="nudge" />
    </Link>
  );
}

/**
 * Where an offer is answered: the demo has two sides, and the other one is the inbox. One line at the
 * panel's foot while an offer waits there, with the way in, in a new tab so this side stays open.
 */
function InboxLine({ waiting }: { waiting: readonly Pick<Offer, 'managerId'>[] }) {
  // The way in is the manager's view when one of the waiting offers has a manager, else the creator's own.
  const first = waiting.find((o) => o.managerId !== null) ?? waiting[0];
  if (!first) return null;
  return (
    <p className="m-0 flex min-h-10 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-rule-1 px-4 py-2 text-[13px] font-[500] leading-[18px] text-fg-3">
      <span>{copy.waitingInInbox(waiting.length)}</span>
      <a
        href={inboxPath(first.managerId ?? 'independent')}
        target="_blank"
        rel="noreferrer"
        title={copy.newTab}
        className="press group inline-flex items-center gap-1.5 rounded-sm font-[600] text-fg-1 underline decoration-rule-3 underline-offset-4 hover:decoration-fg-1"
      >
        {first.managerId ? copy.openInbox.manager : copy.openInbox.creator}
        <ArrowUpRight aria-hidden="true" size={14} className="nudge" />
        <span className="sr-only">{copy.newTab}</span>
      </a>
    </p>
  );
}

/** A4: the offers of one campaign from useOffers, as rows in one panel. */
export function Tracker({ campaignId, standalone = false }: TrackerProps) {
  const offers = useOffers({ campaignId });
  const action = useOfferAction();
  // Newest first by creation, so a row never moves when an offer is viewed or answered (REQ-lead-22a).
  const rows = offers.data?.offers.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  // Declining a counter ends the offer, so it is confirmed first, as in the inbox (REQ-lead-22c).
  const [confirmDecline, setConfirmDecline] = useState<string | null>(null);
  // The offers that were there when the list first loaded. One that comes later announces itself.
  const first = useRef<ReadonlySet<string> | null>(null);
  if (first.current === null && rows !== undefined) first.current = new Set(rows.map((o) => o.id));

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
    if (offers.isError) {
      return standalone ? (
        <Surface level={1} padding="none" className={STATE_PANEL}>
          <div aria-hidden="true" className="tex-dots" style={{ zIndex: 0 }} />
          <ErrorState className="relative items-center px-6 text-center" title={copy.offersError} onRetry={() => void offers.refetch()} />
        </Surface>
      ) : (
        <ErrorState compact title={copy.offersError} onRetry={() => void offers.refetch()} />
      );
    }
    return standalone ? (
      <Surface level={1} padding="none" aria-busy="true" className="divide-y divide-rule-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex min-h-[60px] items-center gap-3 px-4 py-3">
            <Skeleton shape="circle" width={32} />
            <Skeleton lines={2} width="38%" height={9} />
            <Skeleton width={72} height={20} className="ml-auto" />
          </div>
        ))}
      </Surface>
    ) : null;
  }
  if (rows.length === 0) {
    return standalone ? (
      <Surface level={1} padding="none" className={STATE_PANEL}>
        <div aria-hidden="true" className="tex-dots" style={{ zIndex: 0 }} />
        <EmptyState
          className="relative items-center px-6 text-center"
          icon={<Send />}
          title={copy.otherBrowser}
          action={
            <Button asChild variant="ghost">
              <Link to="/brand">{copy.newBrief}</Link>
            </Button>
          }
        />
      </Surface>
    ) : null;
  }

  return (
    <section className={cn('rise flex scroll-mt-[calc(var(--nav-h)_+_16px)] flex-col gap-3', standalone && 'lg:h-full')}>
      {standalone ? null : (
        <h2 id={TRACKER_HEADING_ID} tabIndex={-1} className="m-0 flex items-center gap-2.5 text-h1 text-fg-1 outline-none">
          {copy.offersHeading}
          <span className="figure inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[5px] bg-tint-2 px-1 text-[11px] font-[560] leading-none text-fg-2">
            {rows.length}
          </span>
        </h2>
      )}
      {offers.isError ? <ErrorState compact title={copy.offersError} onRetry={() => void offers.refetch()} /> : null}
      {/* In the tracker-only view the panel reaches the fold; the rows stay at its top. */}
      <Surface level={1} padding="none" className={cn('overflow-hidden', standalone && 'lg:flex-1')}>
        <div aria-hidden="true" className={`${TRACKER_COLS} border-b border-rule-1 px-4 py-2 max-sm:hidden`}>
          <Overline as="span">{copy.colOffer}</Overline>
          <Overline as="span">{copy.colStatus}</Overline>
          <Overline as="span" className="text-right">
            {copy.colAmount}
          </Overline>
        </div>
        <Stagger as="ul" className="m-0 list-none divide-y divide-rule-1 p-0">
          {rows.map((o) => (
            <TrackerRow
              key={o.id}
              offer={o}
              pending={action.isPending && action.variables?.offerId === o.id}
              onAction={act}
              arrived={first.current !== null && !first.current.has(o.id)}
            />
          ))}
        </Stagger>
        <InboxLine waiting={rows.filter((o) => o.awaiting === 'manager')} />
        {/* From the first acceptance the way to the booking summary is the panel's foot: next to the rows on
            screen and right after them for the keyboard. The tracker-only view has it in its booking panel. */}
        {!standalone && rows.some((o) => o.status === 'accepted') ? <SummaryLink campaignId={campaignId} /> : null}
      </Surface>
      <Dialog
        open={confirmDecline !== null}
        onOpenChange={(open) => {
          if (!open && !action.isPending) setConfirmDecline(null);
        }}
        title={copy.declineDialog.title}
        description={copy.declineDialog.body}
        footer={
          <div className="flex flex-wrap justify-end gap-2">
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

/** What the side column can show for a campaign: read by the page to decide whether there is a side column. */
export function useTrackerSide(campaignId: string) {
  const offers = useOffers({ campaignId });
  const deal = useDeal(campaignId);
  const totals = deal.data && deal.data.state !== 'empty' ? deal.data.totals : null;
  return {
    totals,
    anyAccepted: offers.data?.offers.some((o) => o.status === 'accepted') ?? false,
  };
}

export interface BudgetPanelProps {
  campaignId: string;
  /** The brief's budget, shown until the first acceptance gives the deal its totals. */
  briefBudgetCents?: number | null;
}

/** The budget as a gold meter: used of budget, and what is left. Numbers from useDeal's totals only. */
export function BudgetPanel({ campaignId, briefBudgetCents = null }: BudgetPanelProps) {
  const { totals } = useTrackerSide(campaignId);
  const used = totals && totals.budgetCents !== null && totals.budgetLeftCents !== null ? totals : null;

  let body: ReactNode = null;
  if (used && used.budgetCents !== null && used.budgetLeftCents !== null) {
    body = (
      <>
        <p className="m-0 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-label text-fg-3">
          <span className="inline-flex items-baseline gap-x-1.5 whitespace-nowrap">
            <Money cents={used.budgetUsedCents} size="lg" tone="gold" countUp countFrom={0} />
            <span>{copy.budgetOf}</span>
            <Money cents={used.budgetCents} size="md" />
            {/* The two halves can sit on two lines in a narrow column, so the comma between them is not drawn. */}
            <span>{copy.budgetUsed.replace(/,$/, '')}</span>
          </span>
          <span className="inline-flex items-baseline gap-x-1.5 whitespace-nowrap">
            {/* Over the budget: by how much, in the error colour, not a negative amount left. */}
            {used.budgetLeftCents < 0 ? (
              <>
                <Money cents={-used.budgetLeftCents} size="md" className="text-state-no" />
                <span className="text-state-no">{copy.budgetOver}</span>
              </>
            ) : (
              <>
                <Money cents={used.budgetLeftCents} size="md" countUp countFrom={used.budgetCents} />
                <span>{copy.budgetLeft}</span>
              </>
            )}
          </span>
        </p>
        <Meter
          label={copy.budgetPrefix}
          value={used.budgetUsedCents}
          max={used.budgetCents}
          tone="money"
          size="md"
          valueText={`${formatEur(used.budgetUsedCents)} ${copy.budgetOf} ${formatEur(used.budgetCents)} ${copy.budgetUsed} ${formatEur(Math.abs(used.budgetLeftCents))} ${used.budgetLeftCents < 0 ? copy.budgetOver : copy.budgetLeft}`}
        />
      </>
    );
  } else if (briefBudgetCents !== null) {
    body = (
      <>
        <Money cents={briefBudgetCents} size="lg" />
        <Meter label={copy.budgetPrefix} value={0} max={briefBudgetCents} tone="money" size="md" valueText={formatEur(briefBudgetCents)} />
      </>
    );
  }
  if (body === null) return null;
  return (
    <Surface level={1} padding="none" className="flex flex-col gap-2.5 px-4 pb-4 pt-3.5">
      <Overline as="div">{copy.budgetPrefix}</Overline>
      {body}
    </Surface>
  );
}

/** What is booked so far, from the deal's totals, with the way into the summary. Tracker-only view. */
export function BookingPanel({ campaignId }: { campaignId: string }) {
  const { totals, anyAccepted } = useTrackerSide(campaignId);
  if (!totals || !anyAccepted) return null;
  return (
    <Surface level={1} padding="none" className="flex flex-col">
      <div className="flex flex-col gap-2.5 px-4 pb-3.5 pt-3.5">
        <Overline as="div">{dealCopy.title}</Overline>
        <dl className="m-0 flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-label text-fg-3">{dealCopy.subtotal}</dt>
            <dd className="m-0">
              <Money cents={totals.subtotalCents} size="sm" />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-label text-fg-3">{dealCopy.fee(totals.platformFeeBps / 100)}</dt>
            <dd className="m-0">
              <Money cents={totals.platformFeeCents} size="sm" />
            </dd>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-rule-1 pt-2.5">
            <dt className="text-h3 text-fg-1">{dealCopy.total}</dt>
            <dd className="m-0">
              <Money cents={totals.totalCents} size="lg" tone="gold" countUp countFrom={0} />
            </dd>
          </div>
        </dl>
      </div>
      <SummaryLink campaignId={campaignId} />
    </Surface>
  );
}
