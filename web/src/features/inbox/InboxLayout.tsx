import { useEffect, useRef, useState } from 'react';
import { Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ManagerRail } from '@/app';
import { useMeta, useNewOfferIds, useOffer, useOffers } from '@/lib';
import { ErrorState, PageShell, Skeleton, Surface } from '@/ui';
import { copy } from './copy';
import { InboxIndex, InboxIndexLoading } from './InboxIndex';
import { InboxHeader, InboxList, RowSkeletons } from './InboxList';
import { useStatusChanges } from './status-changes';
import { DEFAULT_VIEW, inboxPath, parseView, viewOfOffer, waitingCounts, type InboxView, type ListFilter } from './view';

/**
 * The frame of both inbox routes. The offers and their poll stay mounted when an offer is opened.
 *
 * While no offer is open: one list across the content width (`InboxIndex`, docs/07-design.md
 * section 9). With an offer open, as before: from 900 px the tabs across the top, the list as a pane
 * on the left and the offer on the right, both as tall as the window with their own scroll; under
 * 900 px the offer fills the page and the page scrolls.
 */
export function InboxLayout() {
  const { offerId } = useParams();
  const [search, setSearch] = useSearchParams();
  const navigate = useNavigate();
  const detailOpen = offerId !== undefined;

  // On the detail route the view is the open offer's; until it has loaded, the view the viewer came from.
  const openOffer = useOffer(offerId ?? '');
  const lastView = useRef<InboxView>(DEFAULT_VIEW);
  const view: InboxView = detailOpen
    ? openOffer.data
      ? viewOfOffer(openOffer.data)
      : lastView.current
    : parseView(search.get('view'));
  lastView.current = view;

  const meta = useMeta();
  const offers = useOffers({ inbox: view });
  // Every view's offers, for the numbers on the tabs.
  const all = useOffers();
  const list = offers.isPlaceholderData ? undefined : offers.data?.offers;
  // The open view's number comes from the list on screen, so the tab and the group counts change in the same frame;
  // the two polls are up to a second apart.
  const counts = all.data ? { ...waitingCounts(all.data.offers), ...(list ? { [view]: waitingCounts(list)[view] } : null) } : undefined;
  const freshIds = useNewOfferIds(list, view);
  const changes = useStatusChanges(list, view);

  const managers = meta.data?.managers;
  const manager = managers?.find((m) => m.id === view);

  // The status filter of the list. It lives here so it is still set when the viewer comes back
  // from an offer; another roster starts from "All" again.
  const [filter, setFilter] = useState<ListFilter>('all');
  const filterView = useRef(view);
  useEffect(() => {
    if (filterView.current === view) return;
    filterView.current = view;
    setFilter('all');
  }, [view]);

  const onViewChange = (next: InboxView) => {
    if (detailOpen) navigate(inboxPath(next));
    else setSearch({ view: next }, { replace: true });
  };

  // The window minus the bar and the page's own padding (16 + 16): the panes run to the foot of the window, where
  // the demo note used to stand. Under 900 px it is a least height, and a long offer scrolls the page. A short
  // window (the stage at 125% is 1024 x 576) gives up 12 px of padding and 4 px of gap to the panes.
  const frame =
    'flex min-h-[calc(100dvh_-_var(--nav-h)_-_32px)] flex-col gap-3 min-[900px]:h-[calc(100dvh_-_var(--nav-h)_-_32px)] min-[900px]:min-h-[440px] [@media(max-height:640px)]:gap-2 min-[900px]:[@media(max-height:640px)]:h-[calc(100dvh_-_var(--nav-h)_-_20px)]';
  // The list pane is 284 px while the window is under 1100 px wide, so the document and the money column both fit beside it.
  const panes =
    'flex min-h-0 flex-1 flex-col gap-3 min-[900px]:grid min-[900px]:grid-cols-[284px_minmax(0,1fr)] min-[1100px]:grid-cols-[320px_minmax(0,1fr)] min-[1184px]:grid-cols-[344px_minmax(0,1fr)]';

  const identity = manager ? { name: manager.name, detail: manager.contact } : undefined;

  if (!detailOpen) {
    return (
      <PageShell area="inbox" identity={identity} width="wide" rail={<ManagerRail page="inbox" />} className="!p-0">
        {managers === undefined ? (
          meta.isError ? (
            <div className="inbox-page">
              <ErrorState title={copy.pageError} onRetry={() => void meta.refetch()} className="rise" />
            </div>
          ) : (
            <InboxIndexLoading />
          )
        ) : (
          <InboxIndex
            view={view}
            onViewChange={onViewChange}
            managers={managers}
            counts={counts}
            offers={offers}
            freshIds={freshIds}
            filter={filter}
            onFilterChange={setFilter}
          />
        )}
      </PageShell>
    );
  }

  return (
    <PageShell
      area="inbox"
      identity={identity}
      rail={<ManagerRail page="decide" offer={openOffer.data} />}
      className="pb-4 pt-4 [@media(max-height:640px)]:pb-2.5 [@media(max-height:640px)]:pt-2.5"
    >
      {managers === undefined ? (
        meta.isError ? (
          <div className={frame}>
            <Surface level={1} padding="none" className="flex flex-1 items-center justify-center px-6 py-12">
              <ErrorState title={copy.pageError} onRetry={() => void meta.refetch()} className="rise py-0" />
            </Surface>
          </div>
        ) : (
          <div className={frame} aria-hidden="true">
            <div className="flex h-10 shrink-0 items-center gap-5 border-b border-rule-1">
              <Skeleton width={84} height={10} />
              <Skeleton width={84} height={10} />
              <Skeleton width={84} height={10} />
            </div>
            <div className={panes}>
              <Surface level={1} padding="none" className="overflow-hidden max-[899px]:flex-1">
                <RowSkeletons />
              </Surface>
              <Surface level={1} padding="none" className="max-[899px]:hidden" />
            </div>
          </div>
        )
      ) : (
        <div className={frame}>
          <InboxHeader view={view} onViewChange={onViewChange} managers={managers} counts={counts} className="max-[899px]:hidden" />
          <div className={panes}>
            <InboxList view={view} offers={offers} freshIds={freshIds} changes={changes} selectedId={offerId} className="max-[899px]:hidden" />
            <Outlet />
          </div>
        </div>
      )}
    </PageShell>
  );
}
