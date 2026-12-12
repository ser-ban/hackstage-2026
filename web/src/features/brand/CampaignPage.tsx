import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { offerTotals } from '@shared/money';
import { BrandRail } from '@/app';
import { EXAMPLE_BRAND } from '@/app/example-brand';
import { pageTop, useCampaignStore, useOffers, useShortlist } from '@/lib';
import { newId } from '@/lib/ids';
import { cn } from '@/lib/cn';
import { AnchorLabel, Button, ErrorState, PageShell, Segmented, Skeleton, Stagger, Surface, Tabs } from '@/ui';
import { receiptCounts } from './receipt';
import { BriefQuote } from './BriefQuote';
import { copy } from './copy';
import { fiftyForOne } from './fifty';
import { FiftyStrip } from './FiftyStrip';
import { IndexCard } from './IndexCard';
import { ProfileSheet } from './ProfileSheet';
import { RosterCard } from './RosterCard';
import { ShortlistBanners } from './ShortlistBanners';
import { OfferDrawer } from './OfferDrawer';
import { OfferTray } from './OfferTray';
import { newBlock, type OfferBlockState } from './offer-blocks';
import { BookingPanel, BudgetPanel, Tracker, TRACKER_HEADING_ID, useTrackerSide } from './Tracker';

/** Moves focus to an element once it is in the page (it may wait for a refetch). Keyboard users keep their place. */
function focusWhenReady(id: string, tries = 20) {
  const el = document.getElementById(id);
  if (el) {
    el.focus({ preventScroll: true });
    // The panel the element heads is brought under the top bar (its scroll margin), so the offers that were just
    // sent are in view whatever the layout. A jump under reduced motion.
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const panel = el.closest('section') ?? el;
    const top = panel.getBoundingClientRect().top;
    // Already in the upper part of the window: nothing moves.
    if (top < pageTop() || top > window.innerHeight * 0.3) panel.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  } else if (tries > 0) window.setTimeout(() => focusWhenReady(id, tries - 1), 100);
}

type Origin = { x: number; y: number; size: number };

// The page: a main column and a side column of 300 to 360 px from 980 px. Below that the side column is a strip on top.
const PAGE = 'grid gap-6 lg:grid-cols-[minmax(0,1fr)_clamp(300px,28vw,360px)] lg:items-start';
// The side column stays in view while the list scrolls. The pixel of padding keeps the panels' rings inside the scroll box.
const SIDE = 'flex min-w-0 flex-col gap-4 lg:sticky lg:top-[calc(var(--nav-h)_+_8px)] lg:-m-px lg:max-h-[calc(100dvh_-_var(--nav-h)_-_24px)] lg:overflow-y-auto lg:p-px';
// A short window (the stage at 125% zoom is 1024 x 576) gives up 16 px above the page: the step rail stands there.
const SHORT_TOP = '[@media(max-height:640px)]:pt-3';
// The AI mark is drawn at 10 px by the primitive; on these pages nothing is smaller than `micro` (11 px).
const MARK_11 = '[&_[data-ai]>span:first-child]:text-[11px]';
// Two cards per row at every width from 560 px: the side column is 300 px at 1024 wide, and in a card the
// handle has the full width under the name, so it does not break (this replaces one card per row from 980 to 1149 px).
// From 1480 px the page is wide enough for a third card (344 px each at 1512, the width of a card at 1152).
const GRID = 'grid gap-4 sm:grid-cols-2 min-[1480px]:grid-cols-3';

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
        <Surface key={i} level={1} padding="none" className="flex flex-col">
          <div className="flex items-center gap-3 px-4 pt-4">
            <Skeleton shape="circle" width={40} />
            <Skeleton lines={2} width="46%" height={10} />
          </div>
          <div className="flex flex-col gap-3 px-4 pb-4 pt-4">
            <Skeleton width={150} height={8} />
            <Skeleton lines={3} height={10} />
            <Skeleton width={220} height={24} />
          </div>
          <div className="border-t border-rule-1 px-4 py-3">
            <Skeleton width={96} height={28} />
          </div>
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
  const side = useTrackerSide(campaignId);
  const [tab, setTab] = useState<'roster' | 'index'>('roster');
  // The order of the cards: the matcher's (the default), or by Authority. A choice for this visit only.
  const [sort, setSort] = useState<'fit' | 'authority'>('fit');
  const [sortRuns, setSortRuns] = useState(0);

  const own = campaignId === store.campaignId && store.shortlist !== null && store.brief !== null;
  const listHeading = useRef<HTMLHeadingElement>(null);
  // Focus starts in the page, not on its body: at the list, or, when the campaign already has offers (a
  // reload), at the Offers heading, the first thing on the page, so the rows and the way to the booking
  // summary are the next Tab stops. It waits for the first answer of the offers poll to know which.
  const placed = useRef(false);
  const knownOffers = offersQuery.data?.offers.length;
  const offersFailed = offersQuery.isError;
  useEffect(() => {
    if (!own || placed.current) return;
    if (knownOffers === undefined && !offersFailed) return;
    placed.current = true;
    // Someone who has already moved focus keeps it.
    if (document.activeElement !== null && document.activeElement !== document.body) return;
    if (knownOffers !== undefined && knownOffers > 0) focusWhenReady(TRACKER_HEADING_ID);
    else listHeading.current?.focus({ preventScroll: true });
  }, [own, knownOffers, offersFailed]);
  const identity = { name: EXAMPLE_BRAND.name, detail: EXAMPLE_BRAND.contact };

  if (!own || store.shortlist === null || store.brief === null) {
    // The tracker-only view: the offers as the main column; budget and booking beside them once the deal has totals.
    const briefText = offersQuery.data?.offers[0]?.brief.text ?? null;
    const hasSide = side.totals !== null || briefText !== null;
    return (
      // A campaign with no offer here has no step behind it (another browser's, or an address that never was): no rail.
      <PageShell
        area="brand"
        identity={identity}
        rail={offersQuery.data && offersQuery.data.offers.length > 0 ? <BrandRail page="campaign" campaignId={campaignId} offers={offersQuery.data.offers} /> : undefined}
        className={cn(SHORT_TOP, 'flex flex-col')}
      >
        <div className="flex flex-1 flex-col gap-5 [@media(max-height:640px)]:gap-4">
          <h1 className="m-0 text-h1 text-fg-1">{copy.offersHeading}</h1>
          {/* The columns reach the fold: the offers panel takes the height, the side column stays at its own. */}
          <div className={hasSide ? cn(PAGE, 'flex-1 lg:items-stretch') : 'flex flex-1 flex-col'}>
            <Tracker campaignId={campaignId} standalone />
            {hasSide ? (
              <Stagger as="aside" className={cn(SIDE, 'lg:self-start')}>
                <BudgetPanel campaignId={campaignId} />
                <BookingPanel campaignId={campaignId} />
                {/* The brief as the offers carry it: this browser did not write it, so there are no parsed slots. */}
                {briefText !== null ? <BriefQuote text={briefText} brief={null} /> : null}
              </Stagger>
            ) : null}
          </div>
        </div>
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

  // "In budget" on a card is the plain comparison a viewer can check: this profile's price, with the platform
  // fee, is within what is left of the budget (the brief's budget until the deal has totals).
  const budgetLeftCents = side.totals?.budgetLeftCents ?? brief.budgetCents;
  const fitsBudget = (anchorCents: number) => {
    if (budgetLeftCents === null) return false;
    const left = offerTotals([anchorCents], budgetLeftCents).budgetLeftCents;
    return left !== null && left >= 0;
  };

  const noOffersYet = offersQuery.data !== undefined && offerRows.length === 0 && !anyJustSent;
  // "50 for the price of one": what the brief's budget books, one creator or several. Shown until an offer is
  // out; "Pick these" ticks the set.
  const fifty = !onIndexTab && noOffersYet ? fiftyForOne(shortlist.roster, brief.budgetCents) : null;
  const pickMany = fifty ? () => setSelected(new Set(fifty.many.items.map((item) => item.creator.id))) : undefined;

  // Once the order has been changed the cards settle into their new places; nothing flies in from the Field again.
  const flying = origins.size > 0 && sortRuns === 0;
  const List = flying ? 'div' : Stagger;
  const rosterShown = sort === 'authority' ? [...shortlist.roster].sort((a, b) => b.creator.authority - a.creator.authority || a.rank - b.rank) : shortlist.roster;

  return (
    <PageShell area="brand" identity={identity} rail={<BrandRail page="campaign" campaignId={campaignId} offers={offerRows} />} className={SHORT_TOP}>
      <div className={cn(PAGE, MARK_11)}>
        {/* The side column from 980 px, a strip above the page below that: the budget first, so its line is
            above the fold in a short window, then the brief collapsed to a quoted panel. */}
        <aside className={cn(SIDE, 'lg:col-start-2 lg:row-start-1')}>
          {onIndexTab ? null : <BudgetPanel campaignId={campaignId} briefBudgetCents={brief.budgetCents} />}
          {/* In a window up to 760 px high the strip stands here, so the first row of cards stays above the fold. */}
          {fifty ? <FiftyStrip fifty={fifty} layout="stack" onPick={pickMany} className="hidden [@media(max-height:760px)]:lg:flex" /> : null}
          <BriefQuote
            text={store.briefText}
            brief={brief}
            hideMoney={onIndexTab}
            trailing={
              noOffersYet ? (
                <Button asChild variant="quiet" size="sm" className="-mr-2">
                  <Link to="/brand">{copy.editBrief}</Link>
                </Button>
              ) : undefined
            }
          />
        </aside>

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-1 [@media(max-height:640px)]:gap-5">
          {onIndexTab ? null : <Tracker campaignId={campaignId} />}

          <section className="flex flex-col gap-4 [@media(max-height:640px)]:gap-3">
            <header className="flex flex-col gap-1">
              {onIndexTab ? null : (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5">
                  {/* In a short window the title is a step smaller, so the sort control stands beside it and costs no height. */}
                  <h2 ref={listHeading} tabIndex={-1} className="m-0 text-h1 text-fg-1 outline-none [@media(max-height:640px)]:text-[24px] [@media(max-height:640px)]:leading-[28px]">
                    {copy.listHeading}
                  </h2>
                  <Segmented
                    label={copy.sortLabel}
                    value={sort}
                    onChange={(next) => {
                      if (next === sort) return;
                      setSort(next);
                      setSortRuns((runs) => runs + 1);
                    }}
                    items={[
                      { value: 'fit', label: copy.sortFit },
                      { value: 'authority', label: copy.authority },
                    ]}
                  />
                </div>
              )}
              <p className="m-0 text-label text-fg-3">{copy.receipt(counts.w, counts.c, counts.t)}</p>
            </header>

            <ShortlistBanners shortlist={shortlist} retrying={retrying} onRetry={doRetry} />
            {retry.isError ? <ErrorState compact title={copy.refetchError} onRetry={doRetry} /> : null}

            {fifty ? <FiftyStrip fifty={fifty} layout="row" onPick={pickMany} className="[@media(max-height:760px)]:lg:hidden" /> : null}

            {hasIndex ? (
              <Tabs
                value={tab}
                onChange={(v) => setTab(v === 'index' ? 'index' : 'roster')}
                items={[
                  { value: 'roster', label: copy.tabBookable, count: shortlist.roster.length },
                  { value: 'index', label: copy.tabIndex, count: shortlist.index.length },
                ]}
              />
            ) : null}

            {onIndexTab ? (
              <List key="index" className={GRID}>
                {shortlist.index.map((item, i) => (
                  <IndexCard key={item.creator.id} item={item} index={i} onOpen={setProfileId} origin={origins.get(item.creator.id)} />
                ))}
              </List>
            ) : retrying ? (
              <CardSkeletons />
            ) : (
              <List key={`roster-${sortRuns}`} className={GRID}>
                {rosterShown.map((item, i) => (
                  <RosterCard
                    key={item.creator.id}
                    item={item}
                    index={i}
                    origin={flying ? origins.get(item.creator.id) : undefined}
                    selected={selected.has(item.creator.id)}
                    onToggle={toggle}
                    onOpen={setProfileId}
                    offer={offerOf(item.creator.id)}
                    justSent={justSent(item.creator.id)}
                    inBudget={fitsBudget(item.anchorCents)}
                    underTray={chosen.length > 0}
                  />
                ))}
              </List>
            )}
            {onIndexTab ? null : (
              <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-[12px] font-[420] leading-4 text-fg-3">
                <span>{copy.disclosure}</span>
                {anyEstimate ? <AnchorLabel kind="estimate" className="text-[12px] font-[420] leading-4" /> : null}
              </p>
            )}
          </section>
          {!onIndexTab && chosen.length > 0 ? <OfferTray count={chosen.length} items={chosen} onSend={openDrawer} /> : null}
        </div>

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
          onSent={(id) => setSentAt((prev) => new Map(prev).set(id, Date.now()))}
          onAllSent={allSent}
        />
      </div>
    </PageShell>
  );
}
