import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { Offer } from '@shared/contracts';
import { deliverableLabel, formatDate } from '@shared/format';
import { allowedActions } from '@shared/offer-machine';
import { priceVerdict } from '@shared/pricing';
import { cn, useOffer, useOfferAction } from '@/lib';
import { AiMark, Avatar, Button, ErrorState, EvidenceChips, FitTag, PlatformIcon, Quote, Skeleton, StatusPill } from '@/ui';
import { breakdownModel, wasCountered } from './breakdown';
import { copy } from './copy';
import { MoneyBreakdown } from './MoneyBreakdown';
import { OfferActions } from './OfferActions';
import { PriceCheck } from './PriceCheck';
import { DEFAULT_VIEW, inboxPath, viewOfOffer, type InboxView } from './view';

// Offers this browser session already marked as viewed: a remount does not send the action again.
const viewedIds = new Set<string>();

/** From 900 px the list sits beside the detail, so the link is only needed there when `always` is set. */
function BackLink({ view, always = false }: { view: InboxView; always?: boolean }) {
  return (
    <Button
      asChild
      variant="quiet"
      size="sm"
      iconLeft={<ArrowLeft aria-hidden="true" size={18} />}
      className={cn('self-start px-0', !always && 'min-[900px]:hidden')}
    >
      <Link to={inboxPath(view)}>{copy.back}</Link>
    </Button>
  );
}

/** `/inbox/o/:offerId`: the offer as the manager reads it, the money broken down, and the answer. */
export function OfferDetail() {
  const { offerId = '' } = useParams();
  const offer = useOffer(offerId);

  // A 404 also replaces an offer that was on screen: after a reset of the demo data it no longer exists.
  const missing = offer.isError && offer.error.status === 404;
  if (offer.data === undefined || missing) {
    if (offer.isError) {
      return (
        <div className="flex flex-col gap-2">
          <BackLink view={offer.data ? viewOfOffer(offer.data) : DEFAULT_VIEW} always />
          <ErrorState title={missing ? copy.notFound : undefined} onRetry={missing ? undefined : () => void offer.refetch()} />
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-6" aria-hidden="true">
        <Skeleton shape="line" width={160} height={20} />
        <Skeleton shape="block" height={72} />
        <Skeleton shape="block" height={140} />
        <Skeleton shape="block" height={260} />
      </div>
    );
  }

  // Keyed by the id so the counter field starts closed on every offer.
  return <OfferDetailBody key={offer.data.id} offer={offer.data} />;
}

function OfferDetailBody({ offer }: { offer: Offer }) {
  const { mutate: sendView } = useOfferAction();
  const [draftCents, setDraftCents] = useState<number | null>(null);

  // Opening the detail marks the offer as viewed.
  useEffect(() => {
    if (offer.status !== 'sent' || viewedIds.has(offer.id)) return;
    viewedIds.add(offer.id);
    sendView({ offerId: offer.id, actor: 'manager', type: 'view' }, { onError: () => viewedIds.delete(offer.id) });
  }, [offer.id, offer.status, sendView]);

  const { creator } = offer;
  const message = offer.message?.trim();
  const check = priceVerdict(offer.currentPriceCents, offer.anchorCents);
  const model = breakdownModel(offer, draftCents);
  const allowed = allowedActions(offer, 'manager');
  const canAct = allowed.length > 0;
  // "Suggested counter" is only said while the manager can still answer. After the brand declines a
  // counter the number on the table is the manager's own, so there is nothing to check it against.
  const declinedCounter = offer.status === 'declined' && wasCountered(offer);
  const showPriceCheck = !declinedCounter && (check.verdict !== 'below' || allowed.includes('counter'));

  return (
    <article className="flex min-w-0 flex-col gap-6">
      <BackLink view={viewOfOffer(offer)} />

      <header className="flex flex-wrap items-center gap-4">
        <Avatar id={creator.id} name={creator.name} size="lg" ring="example" />
        <div className="flex min-w-[12rem] flex-1 flex-col">
          <h1 className="m-0 truncate text-h1 text-fg-1">{creator.name}</h1>
          <p className="m-0 flex flex-wrap items-center gap-x-2 text-label text-fg-3">
            <span>@{creator.handle}</span>
            <PlatformIcon platform={creator.platform} size={16} withLabel />
            <span>{copy.exampleTag}</span>
          </p>
        </div>
        <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" />
      </header>

      {/*
        One column, in reading order: brief, money, then terms and fit. From 1240 px: brief, terms
        and fit on the left, the money and the actions on the right. At every width the actions
        stay at the bottom edge of the window when they would fall below it, so the answer is
        always in reach (also with the note field open).
      */}
      <div className="grid gap-6 min-[1240px]:grid-cols-[minmax(0,1fr)_400px] min-[1240px]:grid-rows-[auto_1fr] min-[1240px]:items-start min-[1240px]:gap-x-8">
        <section aria-labelledby="offer-brief" className="flex min-w-0 flex-col gap-3 min-[1240px]:col-start-1">
          <h2 id="offer-brief" className="m-0 text-body text-fg-3">
            {copy.briefHeading(offer.brand.name)}
          </h2>
          <Quote clamp={false}>{offer.brief.text}</Quote>
          {message ? (
            <div className="mt-1 flex flex-col gap-1">
              <h3 className="m-0 text-body text-fg-3">{copy.messageHeading(offer.brand.name)}</h3>
              <p className="m-0 whitespace-pre-wrap text-body-lg text-fg-1">{message}</p>
            </div>
          ) : null}
        </section>

        <div className="flex min-w-0 flex-col gap-4 min-[1240px]:col-start-2 min-[1240px]:row-span-2 min-[1240px]:row-start-1">
          <MoneyBreakdown model={model} name={creator.name} />
          {showPriceCheck ? <PriceCheck offer={offer} /> : null}
          <div
            className={cn(
              // With buttons, the bar stays at the bottom edge of the window. A status line has nothing
              // to keep in reach, so it stays in the flow and covers no amount.
              canAct &&
                'sticky bottom-0 z-sticky -mx-4 border-t border-rule-1 bg-surface-0 px-4 py-3 md:-mx-8 md:px-8 min-[900px]:mx-0 min-[900px]:px-0 min-[1240px]:border-t-0',
            )}
          >
            <OfferActions
              offer={offer}
              draftCents={draftCents}
              onDraftChange={setDraftCents}
              counterPrefillCents={check.suggestedCounterCents ?? offer.currentPriceCents}
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-col gap-6 min-[1240px]:col-start-1">
          <section aria-labelledby="offer-terms" className="flex flex-col gap-3">
            <h2 id="offer-terms" className="m-0 text-body text-fg-3">
              {copy.termsHeading}
            </h2>
            <dl className="m-0 grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-1 text-body">
              <dt className="text-fg-3">{copy.termsDeliverable}</dt>
              <dd className="m-0 text-fg-1">{deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}</dd>
              <dt className="text-fg-3">{copy.termsDue}</dt>
              <dd className="m-0 text-fg-1">{formatDate(offer.dueDate)}</dd>
            </dl>
          </section>

          <section aria-labelledby="offer-fit" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 id="offer-fit" className="m-0 text-body text-fg-3">
                {copy.fitHeading(creator.name)}
              </h2>
              <FitTag level={offer.fit.level} />
            </div>
            <p className="m-0 text-body-lg text-fg-1">
              <AiMark source={offer.fit.reasonSource}>{offer.fit.reason}</AiMark>
            </p>
            {offer.fit.caveat !== null ? <p className="m-0 text-body text-fg-3">{offer.fit.caveat}</p> : null}
            <EvidenceChips evidence={offer.fit.evidence} />
          </section>
        </div>
      </div>
    </article>
  );
}
