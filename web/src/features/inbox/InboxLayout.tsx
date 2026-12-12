import { useRef } from 'react';
import { Link, Outlet, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { cn, useMeta, useNewOfferIds, useOffer, useOffers } from '@/lib';
import { PageShell } from '@/ui';
import { InboxList } from './InboxList';
import { DEFAULT_VIEW, inboxPath, offerPath, parseView, viewOfOffer, waitingCounts, type InboxView } from './view';

/**
 * The frame of both inbox routes. The list and its poll stay mounted when an offer is opened:
 * from 900 px the list is a 360 px pane beside the detail, under 900 px the detail replaces it.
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
  // Every view's offers, for the numbers on the tabs. In the narrow pane beside a detail the tabs carry none.
  const all = useOffers();
  const counts = all.data && !detailOpen ? waitingCounts(all.data.offers) : undefined;
  const freshIds = useNewOfferIds(offers.isPlaceholderData ? undefined : offers.data?.offers, view);

  const manager = meta.data?.managers.find((m) => m.id === view);

  const onViewChange = (next: InboxView) => {
    if (detailOpen) navigate(inboxPath(next));
    else setSearch({ view: next }, { replace: true });
  };

  return (
    <PageShell area="inbox" identity={manager ? { name: manager.name, detail: manager.contact } : undefined}>
      <div
        className={cn(
          detailOpen && 'min-[900px]:grid min-[900px]:grid-cols-[360px_minmax(0,1fr)] min-[900px]:items-start min-[900px]:gap-8',
        )}
      >
        <div className={cn(detailOpen && 'hidden min-[900px]:block')}>
          <InboxList
            view={view}
            onViewChange={onViewChange}
            meta={meta}
            offers={offers}
            counts={counts}
            freshIds={freshIds}
            selectedId={offerId}
            compact={detailOpen}
            wrapRow={(id, row) => (
              <Link to={offerPath(id)} className="block rounded-md text-inherit no-underline">
                {row}
              </Link>
            )}
          />
        </div>
        <Outlet />
      </div>
    </PageShell>
  );
}
