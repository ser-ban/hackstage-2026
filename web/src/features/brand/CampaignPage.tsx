import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { EXAMPLE_BRAND } from '@/app/example-brand';
import { useCampaignStore, useOffers, useShortlist } from '@/lib';
import { newId } from '@/lib/ids';
import { AnchorLabel, Button, ErrorState, Money, PageShell, Skeleton, Surface, Tabs } from '@/ui';
import { receiptCounts } from './receipt';
import { BriefQuote } from './BriefQuote';
import { copy } from './copy';
import { IndexCard } from './IndexCard';
import { ProfileSheet } from './ProfileSheet';
import { RosterCard } from './RosterCard';
import { ShortlistBanners } from './ShortlistBanners';
import { OfferDrawer } from './OfferDrawer';
import { OfferTray } from './OfferTray';
import { newBlock, type OfferBlockState } from './offer-blocks';
import { Tracker, TRACKER_HEADING_ID } from './Tracker';

/** Moves focus to an element once it is in the page (it may wait for a refetch). Keyboard users keep their place. */
function focusWhenReady(id: string, tries = 20) {
  const el = document.getElementById(id);
  if (el) el.focus({ preventScroll: true });
  else if (tries > 0) window.setTimeout(() => focusWhenReady(id, tries - 1), 100);
}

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [blocks, setBlocks] = useState<Record<string, OfferBlockState>>({});
  // When each creator's offer was sent from this page. It only bridges the gap until the next poll:
  // after that the server's offers decide the pill and "Edit brief", so a Reset clears both (REQ-lead-22d).
  const [sentAt, setSentAt] = useState<ReadonlyMap<string, number>>(new Map());
  const [profileId, setProfileId] = useState<string | null>(null);
  const offersQuery = useOffers({ campaignId });
  const [tab, setTab] = useState<'roster' | 'index'>('roster');

  const own = campaignId === store.campaignId && store.shortlist !== null && store.brief !== null;
  const listHeading = useRef<HTMLHeadingElement>(null);
  // Arriving from the wait, focus starts at the list, not on the page body.
  useEffect(() => {
    if (own) listHeading.current?.focus({ preventScroll: true });
  }, [own]);
  const identity = { name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact };

  if (!own || store.shortlist === null || store.brief === null) {
    return (
      <PageShell area="brand" identity={identity}>
        <section className="flex flex-col gap-4">
          <h1 className="m-0 text-h1 text-fg-1">{copy.offersHeading}</h1>
          <Tracker campaignId={campaignId} standalone />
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
  const offerRows = offersQuery.data?.offers ?? [];
  const offerOf = (creatorId: string) => offerRows.find((o) => o.creator.id === creatorId);
  const justSent = (creatorId: string) => {
    const at = sentAt.get(creatorId);
    return at !== undefined && offersQuery.dataUpdatedAt <= at;
  };
  const anyJustSent = [...sentAt.keys()].some(justSent);
  const chosen = shortlist.roster.filter((r) => selected.has(r.creator.id) && !offerOf(r.creator.id) && !justSent(r.creator.id));

  const openDrawer = () => {
    setBlocks((prev) => {
      const next = { ...prev };
      for (const item of chosen) if (!next[item.creator.id]) next[item.creator.id] = newBlock(item, newId('off'));
      return next;
    });
    setDrawerOpen(true);
  };
  const allSent = () => {
    setDrawerOpen(false);
    setSelected(new Set());
    setBlocks({});
    // The tray that opened the sheet is gone; focus goes to the tracker instead of the page body.
    window.setTimeout(() => focusWhenReady(TRACKER_HEADING_ID), 0);
  };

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
        {onIndexTab ? null : <Tracker campaignId={campaignId} />}
        <header className="flex flex-col gap-4">
          <BriefQuote text={store.briefText} brief={brief} hideMoney={onIndexTab} compact oneLine />
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-body-lg text-fg-2">
            <span>{copy.receipt(counts.w, counts.c, counts.t)}</span>
            {brief.budgetCents !== null && !onIndexTab ? (
              <span>
                {copy.budgetPrefix} <Money cents={brief.budgetCents} size="md" />
                {copy.budgetSuffix}
              </span>
            ) : null}
            {offersQuery.data !== undefined && offerRows.length === 0 && !anyJustSent ? (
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
              <IndexCard key={item.creator.id} item={item} index={i} onOpen={setProfileId} origin={origins.get(item.creator.id)} />
            ))}
          </div>
        ) : (
          <section className="flex flex-col gap-4">
            <h2 ref={listHeading} tabIndex={-1} className="m-0 text-h2 text-fg-1 outline-none">
              {copy.listHeading}
            </h2>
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
                    onOpen={setProfileId}
                    offer={offerOf(item.creator.id)}
                    justSent={justSent(item.creator.id)}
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
        {!onIndexTab && chosen.length > 0 ? <OfferTray count={chosen.length} onSend={openDrawer} /> : null}
        <ProfileSheet
          item={
            profileId === null
              ? null
              : (shortlist.roster.find((r) => r.creator.id === profileId) ?? shortlist.index.find((r) => r.creator.id === profileId) ?? null)
          }
          onClose={() => setProfileId(null)}
          selected={profileId !== null && selected.has(profileId)}
          onToggle={toggle}
          offer={profileId === null ? undefined : offerOf(profileId)}
          justSent={profileId !== null && justSent(profileId)}
        />
        <OfferDrawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          items={shortlist.roster.filter((r) => selected.has(r.creator.id))}
          blocks={blocks}
          onBlock={(id, next) => setBlocks((prev) => ({ ...prev, [id]: next }))}
          campaignId={campaignId}
          brief={brief}
          briefText={store.briefText}
          onSent={(id) => {
            setSentAt((prev) => new Map(prev).set(id, Date.now()));
            window.scrollTo({ top: 0 });
          }}
          onAllSent={allSent}
        />
      </div>
    </PageShell>
  );
}
