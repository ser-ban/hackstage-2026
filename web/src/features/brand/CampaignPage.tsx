import { useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { EXAMPLE_BRAND } from '@/app/example-brand';
import { useCampaignStore, useShortlist } from '@/lib';
import { AnchorLabel, Button, ErrorState, Money, PageShell, Skeleton, Surface, Tabs } from '@/ui';
import { receiptCounts } from './receipt';
import { BriefQuote } from './BriefQuote';
import { copy } from './copy';
import { IndexCard } from './IndexCard';
import { RosterCard } from './RosterCard';
import { ShortlistBanners } from './ShortlistBanners';
import { TrackerRows } from './TrackerRows';

type Origin = { x: number; y: number; size: number };

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-6';

function originsFrom(state: unknown): Map<string, Origin> {
  const map = new Map<string, Origin>();
  const list = (state as { origins?: unknown } | null)?.origins;
  if (Array.isArray(list)) {
    for (const o of list as { id?: string; x: number; y: number; size: number }[]) {
      if (o && typeof o.id === 'string') map.set(o.id, { x: o.x, y: o.y, size: o.size });
    }
  }
  return map;
}

function CardSkeletons() {
  return (
    <div className={GRID} aria-busy="true">
      {[0, 1, 2, 3].map((i) => (
        <Surface key={i} level={1} className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Skeleton shape="circle" width={56} />
            <Skeleton lines={2} />
          </div>
          <Skeleton lines={3} />
          <Skeleton width={120} height={28} />
        </Surface>
      ))}
    </div>
  );
}

/** A2 shortlist when this browser started the campaign; otherwise the tracker-only view. */
export function CampaignPage() {
  const { campaignId = '' } = useParams();
  const location = useLocation();
  const origins = useMemo(() => originsFrom(location.state), [location.state]);

  const store = useCampaignStore();
  const retry = useShortlist();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [tab, setTab] = useState<'roster' | 'index'>('roster');

  const own = campaignId === store.campaignId && store.shortlist !== null && store.brief !== null;
  const identity = { name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact };

  if (!own || store.shortlist === null || store.brief === null) {
    return (
      <PageShell area="brand" identity={identity}>
        <section className="flex flex-col gap-4">
          <h1 className="m-0 text-h1 text-fg-1">{copy.offersHeading}</h1>
          <TrackerRows campaignId={campaignId} />
        </section>
      </PageShell>
    );
  }

  const { shortlist, brief } = store;
  const hasIndex = shortlist.index.length > 0;
  const onIndexTab = hasIndex && tab === 'index';
  const anyEstimate = shortlist.roster.some((r) => r.anchorKind === 'estimate');
  const counts = receiptCounts(shortlist, store.candidates.length);
  const retrying = retry.isPending;

  const doRetry = () =>
    retry.mutate(
      { brief, candidateIds: store.candidates.map((c) => c.id) },
      { onSuccess: (list) => useCampaignStore.getState().setShortlist(list) },
    );

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <PageShell area="brand" identity={identity}>
      <div className="flex flex-col gap-6">
        {/* Slot: the offer tracker (A4) goes here, above the list. */}
        <header className="flex flex-col gap-4">
          <BriefQuote text={store.briefText} brief={brief} hideMoney={onIndexTab} />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-body-lg text-fg-2">
            <span>{copy.receipt(counts.w, counts.c, counts.t)}</span>
            {brief.budgetCents !== null && !onIndexTab ? (
              <span>
                {copy.budgetPrefix} <Money cents={brief.budgetCents} size="md" />
                {copy.budgetSuffix}
              </span>
            ) : null}
            {store.sentOfferIds.length === 0 ? (
              <Button asChild variant="quiet" size="sm">
                <Link to="/brand">{copy.editBrief}</Link>
              </Button>
            ) : null}
          </div>
        </header>

        <ShortlistBanners shortlist={shortlist} retrying={retrying} onRetry={doRetry} />
        {retry.isError ? <ErrorState compact title={copy.refetchError} onRetry={doRetry} /> : null}

        {hasIndex ? (
          <Tabs
            value={tab}
            onChange={(v) => setTab(v === 'index' ? 'index' : 'roster')}
            items={[
              { value: 'roster', label: copy.tabBookable },
              { value: 'index', label: copy.tabIndex },
            ]}
          />
        ) : null}

        {onIndexTab ? (
          <div className={GRID}>
            {shortlist.index.map((item, i) => (
              <IndexCard key={item.creator.id} item={item} index={i} origin={origins.get(item.creator.id)} />
            ))}
          </div>
        ) : (
          <section className="flex flex-col gap-4">
            <h2 className="m-0 text-h2 text-fg-1">{copy.listHeading}</h2>
            {retrying ? (
              <CardSkeletons />
            ) : (
              <div className={GRID}>
                {shortlist.roster.map((item, i) => (
                  <RosterCard
                    key={item.creator.id}
                    item={item}
                    index={i}
                    origin={origins.get(item.creator.id)}
                    selected={selected.has(item.creator.id)}
                    onToggle={toggle}
                  />
                ))}
              </div>
            )}
            <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-body text-fg-3">
              <span>{copy.disclosure}</span>
              {anyEstimate ? <AnchorLabel kind="estimate" /> : null}
            </p>
          </section>
        )}
        {/* Slot: the sticky offer tray (A3) goes here, rendered only when `selected` is non-empty. */}
      </div>
    </PageShell>
  );
}
