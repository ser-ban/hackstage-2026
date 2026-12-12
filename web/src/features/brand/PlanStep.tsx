import { ArrowLeft, ArrowRight, Clapperboard, Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Offer } from '@shared/contracts';
import { contentPlanPath } from '@/app';
import { useContentPlan } from '@/lib';
import { Button } from '@/ui';
import { copy } from './copy';

/** A preview the manager has shared: the brand is given its clip only then. */
function useSharedPreview(offer: Pick<Offer, 'id' | 'status'>): boolean {
  // The brand's own plan, the entry the content plan page reads: opening the page costs no second fetch.
  // A row asks every 6 s, not every 2 s as the page does: with several accepted offers the tracker stays quiet.
  const plan = useContentPlan(offer.id, { enabled: offer.status === 'accepted', viewer: 'brand', pace: 'row' });
  return offer.status === 'accepted' && plan.data?.preview.status === 'ready' && plan.data.preview.released === true;
}

/**
 * The next step of an accepted offer, on its row in the brand's tracker: "See the content plan",
 * and "Watch the preview" once the creator's side has shared one. Both open the content plan.
 * Renders nothing until the offer is accepted.
 */
export function PlanStep({ offer }: { offer: Pick<Offer, 'id' | 'status'> }) {
  const shared = useSharedPreview(offer);
  if (offer.status !== 'accepted') return null;
  return (
    <Button asChild variant="ghost" size="sm" iconLeft={shared ? <Play aria-hidden="true" /> : <Clapperboard aria-hidden="true" />} data-step={shared ? 'preview' : 'plan'}>
      <Link to={contentPlanPath(offer.id, 'brand')}>{shared ? copy.watchPreview : copy.seePlan}</Link>
    </Button>
  );
}

/**
 * The brand's way on from a content plan, in the page's head. Until a preview is shared: back to
 * the campaign. Once one is shared: the booking summary as the page's one button, and the way back
 * as an arrow beside it, so the head keeps its one row.
 */
export function PlanNextStep({ offer, shared }: { offer: Pick<Offer, 'campaignId'>; shared: boolean }) {
  const campaign = `/brand/c/${encodeURIComponent(offer.campaignId)}`;
  if (!shared) {
    return (
      <Button asChild variant="ghost" size="sm" iconLeft={<ArrowLeft aria-hidden="true" />} className="shrink-0">
        <Link to={campaign}>{copy.backToCampaign}</Link>
      </Button>
    );
  }
  return (
    <span className="flex shrink-0 items-center gap-2">
      <Button asChild variant="ghost" size="sm" className="!w-8 !px-0">
        <Link to={campaign} aria-label={copy.backToCampaign} title={copy.backToCampaign}>
          <ArrowLeft aria-hidden="true" size={15} />
        </Link>
      </Button>
      <Button asChild size="sm" iconRight={<ArrowRight aria-hidden="true" />}>
        <Link to={`${campaign}/summary`}>{copy.summary}</Link>
      </Button>
    </span>
  );
}
