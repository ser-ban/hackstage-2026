import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CircleSlash, EyeOff, Info, Send } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { ConceptId, MediaPolicy, Offer } from '@shared/contracts';
import { deliverableLabel } from '@shared/format';
import { BrandRail, ManagerRail } from '@/app';
import { cn, useContentPlan, useContentPlanAction, useContentPreview, useMeta, useOffer } from '@/lib';
import { Avatar, Banner, Button, EmptyState, ErrorState, Overline, PageShell, PlatformIcon, Quote, Segmented, Sheen, SignTick, Skeleton, Stagger, Surface, toast } from '@/ui';
import { PlanNextStep } from '../brand/PlanStep';
import { briefWithoutMoney } from './brief';
import { ConceptCard } from './ConceptCard';
import { ConsentedClip } from './ConsentedClip';
import { copy, likenessCopy, previewCopy, studioCopy } from './copy';
import { consentBlocks, likenessPath, STUDIO_MANAGER } from './likeness';
import { awaitsRelease, inputItems, previewOffered, previewShown, previewShownToBrand, previewUnavailable } from './preview';
import { PostingTimes } from './PostingTimes';
import { PreviewPanel } from './PreviewPanel';
import { dealCaptions } from './captions/captions';

type Viewer = 'brand' | 'manager';

const dueDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** The manager's side of a deal: the label or agency, or the creator when independent. */
const managerSide = (offer: Offer) => offer.creator.manager?.name ?? offer.creator.name;

// The two sides of the media policy, in the words the studio uses for the same choice.
const POLICY_ITEMS: { value: MediaPolicy; label: string }[] = [
  { value: 'strategy_only', label: studioCopy.strategyOnly },
  { value: 'preview_allowed', label: studioCopy.strategyAndPreview },
];

/** The plan while it is being written: three columns that shimmer under the words that say so. */
function LoadingCards() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <p className="m-0 flex">
        <Sheen className="text-label">{copy.loading}</Sheen>
      </p>
      <div className="grid gap-3 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Surface key={i} level={1} className="flex min-h-[max(320px,calc(100vh-290px))] flex-col gap-4">
            <Skeleton width={96} height={24} />
            <Skeleton width="62%" height={20} />
            <Skeleton lines={2} />
            <Skeleton shape="block" height={72} />
            <Skeleton lines={4} />
            <Skeleton lines={2} />
            <Skeleton shape="block" height={24} width="70%" />
            <Skeleton lines={3} />
            <Skeleton shape="block" height={28} className="mt-auto" />
          </Surface>
        ))}
      </div>
    </div>
  );
}

/**
 * In place of the control that starts a talking preview, while the creator's consent level is
 * `none`: one line that says so and, for a creator of the studio's roster, where the level is set.
 */
function ConsentBlocked({ offer }: { offer: Offer }) {
  const onStudioRoster = offer.managerId === STUDIO_MANAGER;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md bg-tint-1 p-2.5 shadow-[inset_0_0_0_1px_var(--rule-1)]" data-preview="consent">
      <p className="m-0 flex min-w-0 flex-1 basis-[200px] items-start gap-2 text-label text-fg-2">
        <CircleSlash aria-hidden="true" size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-fg-3" />
        <span className="min-w-0">
          {likenessCopy.blocked(offer.creator.name)}
          {onStudioRoster ? ` ${likenessCopy.blockedWhere}` : ''}
        </span>
      </p>
      {onStudioRoster ? (
        <Button asChild variant="ghost" size="sm" iconRight={<ArrowRight aria-hidden="true" />}>
          <Link to={likenessPath(offer.creator.id)}>{likenessCopy.openRoster}</Link>
        </Button>
      ) : null}
    </div>
  );
}

/** In the place of the control: the manager allowed a preview, and the server cannot make one right now. */
function PreviewUnavailable() {
  return (
    <p className="m-0 flex items-start gap-2 rounded-md bg-tint-1 p-2.5 text-label text-fg-2 shadow-[inset_0_0_0_1px_var(--rule-1)]" data-preview="unavailable">
      <CircleSlash aria-hidden="true" size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-fg-3" />
      {previewCopy.unavailable}
    </p>
  );
}

/**
 * The manager's side of the release step, at the end of the staged card's title row. The talent
 * side sees a finished preview first: one line says so and one button shares it with the brand;
 * after that, the line that says it is shared.
 */
function Release({ brand, released, onShare, sharing }: { brand: string; released: boolean; onShare: () => void; sharing: boolean }) {
  // The button leaves when the preview is shared: the focus it held goes to the line that takes its place.
  const wasPrivate = useRef(!released);
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (released && wasPrivate.current) line.current?.focus();
    wasPrivate.current = !released;
  }, [released]);
  if (released) {
    return (
      <p ref={line} tabIndex={-1} className="m-0 flex shrink-0 items-center gap-1.5 rounded-sm text-label text-fg-1 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus" data-release="shared">
        <SignTick size={14} className="text-state-ok" />
        {previewCopy.shared(brand)}
      </p>
    );
  }
  return (
    // The button is taller than the title beside it: the negative margin keeps the row at the title's height.
    <div className="-my-0.5 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2" data-release="private">
      <p className="m-0 flex items-center gap-1.5 text-label text-fg-2">
        <EyeOff aria-hidden="true" size={14} strokeWidth={1.8} className="shrink-0 text-fg-3" />
        {previewCopy.onlyYou}
      </p>
      <Button onClick={onShare} loading={sharing} iconLeft={<Send aria-hidden="true" />}>
        {previewCopy.share(brand)}
      </Button>
    </div>
  );
}

/** `/deal/:offerId/content`: one page for both sides; `?as=manager` or `?as=brand` (default). */
export function ContentPlanPage() {
  const { offerId = '' } = useParams();
  const [search] = useSearchParams();
  const viewer: Viewer = search.get('as') === 'manager' ? 'manager' : 'brand';

  const offerQuery = useOffer(offerId);
  // An offer the server no longer has (a reset on stage) is gone, whatever this window still holds of it.
  const offer = offerQuery.error?.status === 404 ? undefined : offerQuery.data;
  const accepted = offer?.status === 'accepted';
  // Each side reads its own plan: the brand's holds nothing of a preview the manager has not shared.
  const planQuery = useContentPlan(offerId, { enabled: accepted, viewer });
  const plan = accepted ? planQuery.data : undefined;
  const meta = useMeta();
  const action = useContentPlanAction();
  const previewAction = useContentPreview();
  // Only the manager starts a preview: it is their creator's likeness.
  const startPreview = () => {
    previewAction.mutate({ offerId, actor: 'manager' }, { onError: () => toast({ title: previewCopy.startError, tone: 'error' }) });
  };

  // The top bar says who is looking: the brand and its contact, or the manager as the inbox shows them.
  const manager = offer ? meta.data?.managers.find((item) => item.id === offer.managerId) : undefined;
  const identity = offer
    ? viewer === 'brand'
      ? { name: offer.brand.name, detail: offer.brand.contact || undefined }
      : manager
        ? { name: manager.name, detail: manager.contact }
        : { name: managerSide(offer) }
    : undefined;

  const approve = (conceptId: ConceptId) => {
    action.mutate(
      { offerId, actor: 'manager', type: 'approve', conceptId },
      { onError: () => toast({ title: copy.approveError, tone: 'error' }) },
    );
  };

  const setMediaPolicy = (mediaPolicy: MediaPolicy) => {
    if (action.isPending || mediaPolicy === plan?.mediaPolicy) return;
    action.mutate({ offerId, actor: 'manager', type: 'set_media_policy', mediaPolicy }, { onError: () => toast({ title: copy.mediaError, tone: 'error' }) });
  };
  const approvingId = action.isPending && action.variables?.type === 'approve' ? action.variables.conceptId : null;
  // The talent side sees a finished preview first; the manager shares it with the brand.
  const sharePreview = () => {
    action.mutate({ offerId, actor: 'manager', type: 'release_preview' }, { onError: () => toast({ title: previewCopy.shareError, tone: 'error' }) });
  };
  const sharing = action.isPending && action.variables?.type === 'release_preview';
  /** Whether this side has a preview of this concept on screen: the brand's does not depend on the kind of clip. */
  const visible = (current: NonNullable<typeof plan>, concept: NonNullable<typeof plan>['concepts'][number]) =>
    viewer === 'brand' ? previewShownToBrand(current, concept) : previewShown(current, concept);

  // While a preview renders or plays it is the main thing on the page: the approved concept moves
  // to the top, the player in its phone frame on the left, and the details of the deal go under it.
  const approved = plan?.concepts.find((concept) => concept.id === plan.approvedConceptId);
  const onStage =
    plan !== undefined && approved !== undefined && visible(plan, approved) && ['queued', 'rendering', 'ready'].includes(plan.preview.status) ? approved : undefined;

  // The player appears at the top of the page: bring it into view when it does.
  const staged = onStage !== undefined;
  useEffect(() => {
    if (staged) window.scrollTo({ top: 0 });
  }, [staged]);

  let body: ReactNode;
  let strip: ReactNode = null;
  if (offer === undefined) {
    body = offerQuery.isError ? (
      offerQuery.error.status === 404 ? (
        // An offer that is gone (a reset on stage, or an address that never was): one sentence and a way out, by viewer.
        <EmptyState
          title={copy.notFound}
          action={
            <Button asChild variant="ghost" iconLeft={<ArrowLeft aria-hidden="true" />}>
              {viewer === 'manager' ? <Link to="/inbox">{copy.toInbox}</Link> : <Link to="/brand">{copy.toBrief}</Link>}
            </Button>
          }
        />
      ) : (
        <ErrorState title={copy.loadError} onRetry={() => void offerQuery.refetch()} />
      )
    ) : (
      <LoadingCards />
    );
  } else if (!accepted || (plan === undefined && planQuery.error?.code === 'not_accepted')) {
    body = <EmptyState title={copy.notAccepted} />;
  } else if (plan === undefined) {
    body = planQuery.isError ? <ErrorState title={copy.loadError} onRetry={() => void planQuery.refetch()} /> : <LoadingCards />;
  } else {
    const approvedId = plan.approvedConceptId;
    const inputs = inputItems(plan, offer.brand.name);
    const allowed = plan.mediaPolicy === 'preview_allowed';
    const card = (concept: (typeof plan.concepts)[number]) => {
      // The brand sees a preview that exists or renders, never the control that starts one.
      const canStart = viewer === 'manager' && previewOffered(plan, concept);
      const shown = visible(plan, concept);
      const panel = (extra: { size?: 'stage'; header?: ReactNode; children?: ReactNode } = {}) => (
        <PreviewPanel
          preview={plan.preview}
          onScreenText={concept.onScreenText}
          canStart={canStart}
          onStart={startPreview}
          starting={previewAction.isPending}
          captionStyle={dealCaptions(plan.captionStyle, offer.creator)}
          consent={plan.likenessConsent}
          waitingFor={viewer === 'brand' && awaitsRelease(plan.preview) ? managerSide(offer) : undefined}
          tryFor={viewer === 'brand' ? offer.creator.name : undefined}
          {...extra}
        />
      );
      const staged = onStage?.id === concept.id;
      // Only the manager starts a preview, so only the manager is told why this one cannot start.
      const blocked = viewer === 'manager' && consentBlocks(plan, concept);
      const unavailable = viewer === 'manager' && !blocked && previewUnavailable(plan, concept);
      return (
        <ConceptCard
          key={concept.id}
          concept={concept}
          source={plan.source}
          state={approvedId === null ? 'open' : approvedId === concept.id ? 'approved' : 'dimmed'}
          approvedBy={managerSide(offer)}
          onApprove={viewer === 'manager' && approvedId === null ? () => approve(concept.id) : undefined}
          approving={approvingId === concept.id}
          disabled={action.isPending}
          preview={blocked ? <ConsentBlocked offer={offer} /> : unavailable ? <PreviewUnavailable /> : shown && !staged ? panel() : undefined}
          stage={staged ? ({ header, text }) => panel({ size: 'stage', header, children: text }) : undefined}
          action={
            staged && viewer === 'manager' && plan.preview.status === 'ready' ? (
              <Release brand={offer.brand.name} released={plan.preview.released === true} onShare={sharePreview} sharing={sharing} />
            ) : undefined
          }
        />
      );
    };

    // The deal in one panel: the brief as written and what the brand attached, and under them the choice about generated media.
    strip = (
      <Surface level={1} padding="none" className="flex flex-col">
        <div className="flex flex-wrap items-start gap-x-8 gap-y-4 p-4">
          {/* Two lines of the brief; on a very wide window a line stops at a readable length. */}
          <Quote attribution={offer.brand.name} clamp={2} className="min-w-0 flex-1 basis-[420px] [&>blockquote]:max-w-[80ch]">
            {briefWithoutMoney(offer.brief.text) || offer.brief.title}
          </Quote>
          {inputs.length > 0 ? (
            <div className="flex min-w-0 max-w-full flex-col gap-2" data-inputs="">
              <Overline as="span">{copy.inputs}</Overline>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {inputs.map((item) => (
                  <div key={item.kind} className="flex min-w-0 items-center gap-2.5" data-input={item.kind}>
                    {item.image ? <img src={item.image} alt="" className="h-11 w-8 rounded-sm object-cover shadow-[0_0_0_1px_var(--rule-2)]" /> : null}
                    <span className="max-w-[220px] text-label text-fg-2">{item.line}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule-1 px-4 py-2.5" data-media-policy={plan.mediaPolicy}>
          {viewer === 'manager' ? (
            <>
              <div className="flex min-w-0 flex-1 basis-[320px] flex-col">
                <span className="text-label text-fg-1">{copy.mediaSwitch}</span>
                {/* The reason for the default is said while the choice is strategy only. */}
                {allowed ? null : <span className="text-[12px] font-[420] leading-4 text-fg-3">{copy.mediaSwitchNote}</span>}
              </div>
              {/* In a narrow window the two options stand one above the other: nothing is clipped. */}
              <Segmented
                label={copy.mediaSwitch}
                size="md"
                value={plan.mediaPolicy}
                onChange={setMediaPolicy}
                items={POLICY_ITEMS}
                className={cn('max-sm:w-full max-sm:flex-col max-sm:items-stretch', action.isPending && 'opacity-60')}
              />
            </>
          ) : (
            <p className="m-0 text-label text-fg-2">{allowed ? copy.mediaPreviewAllowed : copy.mediaStrategyOnly}</p>
          )}
        </div>
      </Surface>
    );

    const rest = plan.concepts.filter((concept) => concept.id !== onStage?.id);
    body = (
      <>
        {planQuery.isError ? <ErrorState compact title={copy.refetchError} onRetry={() => void planQuery.refetch()} /> : null}
        {plan.source === 'fallback' ? <Banner tone="info">{copy.fallbackBanner}</Banner> : null}
        {onStage ? card(onStage) : null}
        {strip}
        <div className="flex flex-col gap-3">
          <p className="m-0 flex items-center gap-2 text-label text-fg-3">
            <Info aria-hidden="true" size={13} className="shrink-0" />
            {plan.source === 'fallback' ? copy.addOnNoteTemplates : copy.addOnNote}
          </p>
          {/* The cards settle in their own order: it starts at zero, not at this block's place on the page. */}
          <Stagger solid style={{ '--i': 0 } as CSSProperties} className={onStage ? 'grid items-stretch gap-3 lg:grid-cols-2' : 'grid items-stretch gap-3 lg:grid-cols-3'}>
            {rest.map(card)}
          </Stagger>
        </div>
        {/* After what will be made, when to post it: a suggestion for whoever plans the creator's week.
            It sits under the concepts so the first screen of the stage path keeps the approve step. */}
        <PostingTimes offerId={offer.id} />
        <ConsentedClip className="mt-3" />
      </>
    );
  }

  return (
    // In a short window (the stage at 125 % zoom is 1024 x 576) the header is one line and the gaps
    // are tighter, so a player on the stage and its controls stay above the fold.
    <PageShell
      area={viewer === 'manager' ? 'inbox' : 'brand'}
      identity={identity}
      // No rail until the offer is known: a deal that does not exist has no step behind it.
      rail={
        offer === undefined ? undefined : viewer === 'manager' ? (
          <ManagerRail page="content" offer={offer} preview={plan ? { ready: plan.preview.status === 'ready', released: plan.preview.released === true } : null} />
        ) : (
          <BrandRail page="preview" campaignId={offer?.campaignId} offers={offer ? [offer] : undefined} />
        )
      }
      className="[@media(max-height:640px)]:pt-3"
    >
      <Stagger className="flex flex-col gap-5 [@media(max-height:640px)]:gap-3">
        {/* In a short window the title is a step smaller and the way back keeps its place beside it: the
            deliverable and the date go under the title when the row has no room for them. */}
        <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 [@media(max-height:640px)]:flex-nowrap">
          <div className="flex min-w-0 items-center gap-3 [@media(max-height:640px)]:flex-1">
            {offer ? (
              <span className="inline-flex [@media(max-height:640px)]:hidden">
                <Avatar id={offer.creator.id} name={offer.creator.name} />
              </span>
            ) : null}
            <div className="flex min-w-0 flex-col gap-0.5 [@media(max-height:640px)]:flex-row [@media(max-height:640px)]:flex-wrap [@media(max-height:640px)]:items-baseline [@media(max-height:640px)]:gap-x-4">
              <h1 className="m-0 text-h1 text-fg-1 [@media(max-height:640px)]:text-[24px] [@media(max-height:640px)]:leading-[26px]">{offer ? copy.title(offer.creator.name, offer.brand.name) : copy.fallbackTitle}</h1>
              {offer ? (
                <p className="m-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-label text-fg-2">
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="inline-flex text-fg-3">
                      <PlatformIcon platform={offer.creator.platform} size={16} />
                    </span>
                    {deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}
                  </span>
                  <span aria-hidden="true" className="text-fg-4">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays aria-hidden="true" size={14} className="text-fg-3" />
                    {copy.due(dueDate(offer.dueDate))}
                  </span>
                </p>
              ) : null}
            </div>
          </div>
          {offer && viewer === 'brand' ? (
            // The brand's way on: back to the campaign, and the booking summary once a preview is shared.
            <PlanNextStep offer={offer} shared={plan?.preview.status === 'ready' && plan.preview.released === true} />
          ) : offer ? (
            <Button asChild variant="ghost" size="sm" iconLeft={<ArrowLeft aria-hidden="true" />} className="shrink-0">
              <Link to={`/inbox/o/${encodeURIComponent(offer.id)}?view=${offer.managerId ?? 'independent'}`}>{copy.backManager}</Link>
            </Button>
          ) : null}
        </header>
        {body}
      </Stagger>
    </PageShell>
  );
}
