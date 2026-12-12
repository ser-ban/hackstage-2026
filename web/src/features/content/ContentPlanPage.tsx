import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { ConceptId, Offer } from '@shared/contracts';
import { deliverableLabel } from '@shared/format';
import { useContentPlan, useContentPlanAction, useContentPreview, useMeta, useOffer } from '@/lib';
import { Banner, Button, EmptyState, ErrorState, PageShell, Quote, Skeleton, Surface, toast } from '@/ui';
import { briefWithoutMoney } from './brief';
import { Switch } from './_local/Switch';
import { ConceptCard } from './ConceptCard';
import { copy, previewCopy } from './copy';
import { inputItems, previewOffered, previewShown } from './preview';
import { PreviewPanel } from './PreviewPanel';
import { dealCaptions } from './captions/captions';

type Viewer = 'brand' | 'manager';

const dueDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** The manager's side of a deal: the label or agency, or the creator when independent. */
const managerSide = (offer: Offer) => offer.creator.manager?.name ?? offer.creator.name;

function LoadingCards() {
  return (
    <div aria-busy="true">
      <p className="m-0 text-body text-fg-2">{copy.loading}</p>
      <div className="mt-4 grid gap-5 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <Surface key={i} level={1} className="flex flex-col gap-4">
            <Skeleton width={120} height={28} />
            <Skeleton width="70%" height={26} />
            <Skeleton lines={2} />
            <Skeleton lines={4} />
            <Skeleton shape="block" height={64} />
          </Surface>
        ))}
      </div>
    </div>
  );
}

/** `/deal/:offerId/content`: one page for both sides; `?as=manager` or `?as=brand` (default). */
export function ContentPlanPage() {
  const { offerId = '' } = useParams();
  const [search] = useSearchParams();
  const viewer: Viewer = search.get('as') === 'manager' ? 'manager' : 'brand';

  const offerQuery = useOffer(offerId);
  const offer = offerQuery.data;
  const accepted = offer?.status === 'accepted';
  const planQuery = useContentPlan(offerId, { enabled: accepted });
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

  const setMediaPolicy = (allowed: boolean) => {
    action.mutate(
      { offerId, actor: 'manager', type: 'set_media_policy', mediaPolicy: allowed ? 'preview_allowed' : 'strategy_only' },
      { onError: () => toast({ title: copy.mediaError, tone: 'error' }) },
    );
  };
  const approvingId = action.isPending && action.variables?.type === 'approve' ? action.variables.conceptId : null;

  // While a preview renders or plays it is the main thing on the page: the approved concept moves
  // to the top, the player on the left at 300 x 534, and the details of the deal go under it.
  const approved = plan?.concepts.find((concept) => concept.id === plan.approvedConceptId);
  const onStage =
    plan !== undefined && approved !== undefined && previewShown(plan, approved) && ['queued', 'rendering', 'ready'].includes(plan.preview.status) ? approved : undefined;

  // The player appears at the top of the page: bring it into view when it does.
  const staged = onStage !== undefined;
  useEffect(() => {
    if (staged) window.scrollTo({ top: 0 });
  }, [staged]);

  const details = offer ? (
    <>
      <p className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-body-lg text-fg-2">
        <span>{deliverableLabel(offer.deliverable.type, offer.deliverable.qty)}</span>
        <span aria-hidden="true" className="text-fg-4">
          ·
        </span>
        <span>{copy.due(dueDate(offer.dueDate))}</span>
      </p>
      <Quote attribution={offer.brand.name} className="max-w-narrow [&>blockquote]:![-webkit-line-clamp:2]">
        {briefWithoutMoney(offer.brief.text) || offer.brief.title}
      </Quote>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-body text-fg-3">{copy.addOnNote}</p>
        <Button asChild variant="quiet">
          <Link to={viewer === 'manager' ? `/inbox/o/${encodeURIComponent(offer.id)}?view=${offer.managerId ?? 'independent'}` : `/brand/c/${encodeURIComponent(offer.campaignId)}`}>
            {viewer === 'manager' ? copy.backManager : copy.backBrand}
          </Link>
        </Button>
      </div>
    </>
  ) : null;

  let body;
  if (offer === undefined) {
    body = offerQuery.isError ? (
      offerQuery.error.status === 404 ? (
        <EmptyState title={copy.notFound} />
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
      const shown = previewShown(plan, concept) && (viewer === 'manager' || plan.preview.status !== 'none');
      const panel = (extra: { size?: 'stage'; header?: React.ReactNode; children?: React.ReactNode } = {}) => (
        <PreviewPanel
          preview={plan.preview}
          onScreenText={concept.onScreenText}
          canStart={canStart}
          onStart={startPreview}
          starting={previewAction.isPending}
          captionStyle={dealCaptions(plan.captionStyle, offer.creator)}
          {...extra}
        />
      );
      const staged = onStage?.id === concept.id;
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
          preview={shown && !staged ? panel() : undefined}
          stage={staged ? ({ header, text }) => panel({ size: 'stage', header, children: text }) : undefined}
        />
      );
    };
    body = (
      <div className="flex flex-col gap-4">
        {planQuery.isError ? <ErrorState compact title={copy.refetchError} onRetry={() => void planQuery.refetch()} /> : null}
        {plan.source === 'fallback' ? <Banner tone="info">{copy.fallbackBanner}</Banner> : null}
        {onStage ? card(onStage) : null}
        {onStage ? <div className="flex flex-col gap-3">{details}</div> : null}
        {inputs.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3" data-inputs="">
            <span className="text-body text-fg-3">{copy.inputs}</span>
            {inputs.map((item) => (
              <div key={item.kind} className="flex items-center gap-3" data-input={item.kind}>
                {item.image ? <img src={item.image} alt="" className="h-16 w-11 rounded-sm object-cover" /> : null}
                <span className="text-body text-fg-2">{item.line}</span>
              </div>
            ))}
          </div>
        ) : null}
        {viewer === 'manager' ? (
          <div className="flex flex-col gap-1" data-media-policy={plan.mediaPolicy}>
            <Switch checked={allowed} onChange={setMediaPolicy} label={copy.mediaSwitch} disabled={action.isPending} />
            {/* The reason for the default is said while the switch is off. */}
            {allowed ? null : <p className="m-0 text-body text-fg-3">{copy.mediaSwitchNote}</p>}
          </div>
        ) : (
          <p className="m-0 text-body-lg text-fg-2" data-media-policy={plan.mediaPolicy}>
            {allowed ? copy.mediaPreviewAllowed : copy.mediaStrategyOnly}
          </p>
        )}
        <div className={onStage ? 'grid items-start gap-5 lg:grid-cols-2' : 'grid items-start gap-5 lg:grid-cols-3'}>
          {plan.concepts.filter((concept) => concept.id !== onStage?.id).map(card)}
        </div>
      </div>
    );
  }

  return (
    <PageShell area={viewer === 'manager' ? 'inbox' : 'brand'} identity={identity}>
      <header className="flex flex-col gap-3">
        <h1 className="m-0 text-h1 text-fg-1">{offer ? copy.title(offer.creator.name, offer.brand.name) : copy.fallbackTitle}</h1>
        {onStage ? null : details}
      </header>
      <section className={onStage ? 'mt-3' : 'mt-6'}>{body}</section>
    </PageShell>
  );
}
