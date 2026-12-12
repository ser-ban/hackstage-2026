import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import type { Offer } from '@shared/contracts';
import { deliverableLabel, formatDate } from '@shared/format';
import { allowedActions } from '@shared/offer-machine';
import { priceVerdict } from '@shared/pricing';
import { cn, useOffer, useOfferAction } from '@/lib';
import { AiMark, AuthorityRing, Avatar, Button, ErrorState, EvidenceChips, FitTag, Meter, PlatformIcon, Quote, Skeleton, StatusPill, Surface } from '@/ui';
import { breakdownModel, wasCountered } from './breakdown';
import { copy } from './copy';
import { MoneyBreakdown } from './MoneyBreakdown';
import { OfferActions } from './OfferActions';
import { OfferContract } from './OfferContract';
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
      className={cn('-ml-1.5 self-start', !always && 'min-[900px]:hidden')}
    >
      <Link to={inboxPath(view)}>{copy.back}</Link>
    </Button>
  );
}

/** The pane's frame: one panel as tall as the window from 900 px, with its parts scrolling inside. */
const pane = 'flex min-w-0 flex-col min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:overflow-hidden';
const article = 'flex min-w-0 flex-col gap-3 min-[900px]:min-h-0';

/** An overline that names a section of the document. */
function SectionHead({ id, as: Tag = 'h2', children }: { id?: string; as?: 'h2' | 'h3'; children: ReactNode }) {
  return (
    <Tag id={id} className="m-0 text-micro text-fg-3">
      {children}
    </Tag>
  );
}

const META_ITEM =
  "[&>*]:inline-flex [&>*]:items-center [&>*]:whitespace-nowrap [&>*]:before:inline-block [&>*]:before:w-[17px] [&>*]:before:shrink-0 [&>*]:before:text-center [&>*]:before:text-fg-4 [&>*]:before:content-['·']";

// How full the fit meter is drawn for each level. A length, never shown as a number.
const FIT_PART = { strong: 0.9, partial: 0.58, loose: 0.3 } as const;

/** `/inbox/o/:offerId`: the offer as the manager reads it, the money broken down, and the answer. */
export function OfferDetail() {
  const { offerId = '' } = useParams();
  const offer = useOffer(offerId);

  // A 404 also replaces an offer that was on screen: after a reset of the demo data it no longer exists.
  const missing = offer.isError && offer.error.status === 404;
  if (offer.data === undefined || missing) {
    if (offer.isError) {
      return (
        <div className={article}>
          <Surface level={1} padding="none" className={cn(pane, 'items-center justify-center px-6 py-12')}>
            <div className="rise flex flex-col items-start gap-1">
              <ErrorState title={missing ? copy.notFound : copy.offerError} onRetry={missing ? undefined : () => void offer.refetch()} className="py-0" />
              <BackLink view={offer.data ? viewOfOffer(offer.data) : DEFAULT_VIEW} always />
            </div>
          </Surface>
        </div>
      );
    }
    return (
      <div className={article} aria-hidden="true">
        <Surface level={1} padding="none" className={pane}>
          <div className="flex items-center gap-3.5 border-b border-rule-1 px-5 py-4">
            <Skeleton shape="circle" width={40} className="shrink-0" />
            <span className="flex flex-1 flex-col gap-2.5">
              <Skeleton width={180} height={16} />
              <Skeleton width={260} height={9} />
            </span>
            <Skeleton width={148} height={22} className="rounded-full" />
          </div>
          <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_296px] min-[1100px]:grid-cols-[minmax(0,1fr)_340px]">
            <div className="flex flex-col gap-4 px-5 py-5">
              <Skeleton width={150} height={8} />
              <Skeleton lines={4} height={12} />
              <Skeleton width={64} height={8} className="mt-4" />
              <Skeleton lines={2} height={10} width="70%" />
            </div>
            <div className="flex flex-col gap-3 border-t border-rule-1 p-5 lg:border-l lg:border-t-0 lg:px-3 lg:pb-4 lg:pt-[18px] min-[1100px]:px-4">
              <Skeleton width={72} height={8} />
              <Skeleton shape="block" height={148} />
              <Skeleton shape="block" height={44} />
            </div>
          </div>
        </Surface>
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

  // Accepted while this offer was open: the moment gets its gold sweep. An offer opened already accepted does not.
  const openedAs = useRef(offer.status);
  const signed = offer.status === 'accepted' && openedAs.current !== 'accepted';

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
    <article className={article}>
      <BackLink view={viewOfOffer(offer)} />

      <Surface level={1} padding="none" className={pane}>
        <header className="flex shrink-0 flex-wrap items-center gap-x-3.5 gap-y-3 border-b border-rule-1 px-5 py-4 lg:[@media(max-height:640px)]:px-4 lg:[@media(max-height:640px)]:py-2">
          <Avatar id={creator.id} name={creator.name} size="md" ring="example" />
          <div className="flex min-w-[12rem] flex-1 flex-col gap-0.5">
            <h1 className="m-0 truncate text-h1 text-fg-1">{creator.name}</h1>
            {/* A dot before every item, and the row pulled left by one dot under a clip: a line never starts or ends with one. */}
            <p className="m-0 overflow-hidden text-label text-fg-3">
              <span className={cn('-ml-[17px] flex flex-wrap items-center', META_ITEM)}>
                <span>@{creator.handle}</span>
                <span>
                  <PlatformIcon platform={creator.platform} size={16} withLabel className="[&>svg]:h-[14px] [&>svg]:w-[14px]" />
                </span>
              </span>
            </p>
          </div>
          {/* The creator's Authority score, as the profile data gives it. */}
          <AuthorityRing value={creator.authority} caption="side" className="flex-row-reverse" />
          <StatusPill status={offer.status} awaiting={offer.awaiting} viewer="manager" />
        </header>

        {/*
          One scroll for the document. In one column the reading order is brief, money, then terms
          and fit. From 980 px the brief, the terms and the fit are the document on the left and
          the money is a side column (296 px, 340 px from 1100) that stays in view while the document
          scrolls. In a short window (the stage at 125% is 1024 x 576) the paddings tighten and the
          brief shows four lines, so the money, the check and the terms are all there on arrival.
        */}
        <div className="outline-offset-[-2px] min-[900px]:min-h-0 min-[900px]:flex-1 min-[900px]:overflow-y-auto min-[900px]:overscroll-contain">
          {/* The three parts ease into place in order; solid, because they replace a skeleton or another offer. */}
          <div className="settle grid min-h-full lg:grid-cols-[minmax(0,1fr)_296px] lg:grid-rows-[auto_1fr] min-[1100px]:grid-cols-[minmax(0,1fr)_340px]" data-solid="">
            <section aria-labelledby="offer-brief" className="flex min-w-0 flex-col gap-3 px-5 pb-5 pt-[18px] lg:col-start-1 [@media(min-height:820px)]:pb-7 [@media(min-height:820px)]:pt-6 lg:[@media(max-height:640px)]:gap-2.5 lg:[@media(max-height:640px)]:px-4 lg:[@media(max-height:640px)]:pb-4 lg:[@media(max-height:640px)]:pt-3">
              <SectionHead id="offer-brief">{copy.briefHeading}</SectionHead>
              {/* Whole at every size but the short two-column one, where it shows four lines and its title holds the rest. */}
              <Quote clamp={4} className="max-w-[62ch] [&>blockquote]:![-webkit-line-clamp:unset] lg:[@media(max-height:640px)]:[&>blockquote]:![-webkit-line-clamp:4]">
                {offer.brief.text}
              </Quote>
              {message ? (
                <div className="mt-2 flex flex-col gap-2">
                  <SectionHead as="h3">{copy.messageHeading(offer.brand.name)}</SectionHead>
                  <p className="m-0 max-w-[62ch] whitespace-pre-wrap text-body-lg text-fg-1">{message}</p>
                </div>
              ) : null}
            </section>

            <div className="min-w-0 border-t border-rule-1 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l lg:border-t-0 lg:bg-[rgba(255,255,255,0.014)]">
              <div className="p-5 lg:sticky lg:top-0 lg:px-3 lg:pb-4 lg:pt-[18px] min-[1100px]:px-4 lg:[@media(min-height:820px)]:pt-6 lg:[@media(max-height:640px)]:pb-2.5 lg:[@media(max-height:640px)]:pt-3">
                <MoneyBreakdown model={model} name={creator.name} signed={signed}>
                  {showPriceCheck ? <PriceCheck offer={offer} /> : null}
                  {/* Once accepted: the paperwork the status line names, as the template itself. Before the notes, which may fall below the fold. */}
                  <OfferContract offer={offer} className="self-start" />
                </MoneyBreakdown>
              </div>
            </div>

            <div className="flex min-w-0 flex-col lg:col-start-1">
              <section aria-labelledby="offer-terms" className="flex flex-col gap-3 border-t border-rule-1 px-5 py-[18px] [@media(min-height:820px)]:py-6 lg:[@media(max-height:640px)]:px-4 lg:[@media(max-height:640px)]:py-3.5">
                <SectionHead id="offer-terms">{copy.termsHeading}</SectionHead>
                <dl className="m-0 grid grid-cols-2 gap-x-6 gap-y-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-label text-fg-3">{copy.termsDeliverable}</dt>
                    <dd className="m-0 text-body font-[520] text-fg-1">{deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}</dd>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-label text-fg-3">{copy.termsDue}</dt>
                    <dd className="m-0 text-body font-[520] text-fg-1">{formatDate(offer.dueDate)}</dd>
                  </div>
                </dl>
              </section>

              <section aria-labelledby="offer-fit" className="flex flex-col gap-3 border-t border-rule-1 px-5 py-[18px] [@media(min-height:820px)]:py-6 lg:[@media(max-height:640px)]:px-4 lg:[@media(max-height:640px)]:py-3.5">
                <SectionHead id="offer-fit">{copy.fitHeading(creator.name)}</SectionHead>
                <div className="flex items-center gap-3">
                  <FitTag level={offer.fit.level} />
                  {/* The same level as a length. Decorative: the word beside it says it. */}
                  <span aria-hidden="true" className="w-full max-w-[220px]">
                    <Meter label={copy.fitHeading(creator.name)} value={FIT_PART[offer.fit.level]} tone={offer.fit.level === 'strong' ? 'match' : 'neutral'} />
                  </span>
                </div>
                <p className="m-0 max-w-[62ch] text-body-lg text-fg-1">
                  <AiMark source={offer.fit.reasonSource}>{offer.fit.reason}</AiMark>
                </p>
                {offer.fit.caveat !== null ? <p className="m-0 max-w-[62ch] text-label text-fg-3">{offer.fit.caveat}</p> : null}
                <EvidenceChips evidence={offer.fit.evidence} />
              </section>
            </div>
          </div>
        </div>

        <OfferActions
          offer={offer}
          draftCents={draftCents}
          onDraftChange={setDraftCents}
          counterPrefillCents={check.suggestedCounterCents ?? offer.currentPriceCents}
          signed={signed}
          className={cn(
            'shrink-0 rounded-b-md border-t border-rule-1 bg-surface-1 bg-[linear-gradient(var(--tint-1),var(--tint-1))] shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_-14px_18px_-16px_rgba(0,0,0,0.9)]',
            // Under 900 px the page scrolls: with buttons, the bar stays at the bottom edge of the window.
            // A status line has nothing to keep in reach, so it stays in the flow and covers no amount.
            canAct && 'max-[899px]:sticky max-[899px]:bottom-0 max-[899px]:z-sticky',
          )}
        />
      </Surface>
    </article>
  );
}
