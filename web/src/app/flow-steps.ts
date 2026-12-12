// The two flows as steps of a rail: where the visitor is, what is behind them and what they can reach.
// Pure: each page passes what it has already loaded, and nothing here asks the server for anything.
import type { Offer } from '@shared/contracts';
import type { StepRailStep } from '@/ui';
import { contentPlanPath } from './ContentEntry';

// Checked against docs/16-copy-rules.md: one plain word a step, in the order a deal moves.
export const flowCopy = {
  brand: { rail: 'Brand steps', brief: 'Brief', match: 'Match', offer: 'Offer', preview: 'Preview', booked: 'Booked' },
  manager: { rail: 'Manager steps', inbox: 'Inbox', decide: 'Decide', content: 'Content', share: 'Share' },
} as const;

type OfferBit = Pick<Offer, 'id' | 'status' | 'createdAt'>;

export interface BrandFlow {
  /**
   * The page: `brief` the composer, `match` the composer while the search runs, `campaign` the
   * shortlist and tracker, `preview` the content plan, `booked` the booking summary.
   */
  page: 'brief' | 'match' | 'campaign' | 'preview' | 'booked';
  /** The campaign, once there is one. */
  campaignId?: string | null;
  /** The campaign's offers as the page has them (the content plan has the one it shows). */
  offers?: readonly OfferBit[];
}

const campaignPath = (id: string) => `/brand/c/${encodeURIComponent(id)}`;

/** Brief → Match → Offer → Preview → Booked. */
export function brandSteps({ page, campaignId, offers = [] }: BrandFlow): StepRailStep[] {
  const c = flowCopy.brand;
  const accepted = offers.filter((offer) => offer.status === 'accepted').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const hasOffers = offers.length > 0;
  const campaign = campaignId ? campaignPath(campaignId) : undefined;
  const preview = accepted.length > 0 ? contentPlanPath(accepted[0].id, 'brand') : undefined;
  const booked = campaign && accepted.length > 0 ? `${campaign}/summary` : undefined;
  const current = page === 'campaign' ? (hasOffers ? 'offer' : 'match') : page;
  const order = ['brief', 'match', 'offer', 'preview', 'booked'] as const;
  const at = order.indexOf(current);
  // A step behind the current one is ticked only when the data says it happened.
  const happened = { brief: true, match: campaign !== undefined || at > 1, offer: accepted.length > 0, preview: false, booked: false };
  const to = { brief: '/brand', match: campaign, offer: hasOffers ? campaign : undefined, preview, booked };
  return order.map((key, i): StepRailStep => {
    if (i === at) return { key, label: c[key], state: 'current', to: to[key] };
    if (i < at && happened[key]) return { key, label: c[key], state: 'done', to: to[key] };
    return { key, label: c[key], state: to[key] ? 'next' : 'later', to: to[key] };
  });
}

export interface ManagerFlow {
  /** `inbox` the list, `decide` an open offer, `content` that offer's content plan. */
  page: 'inbox' | 'decide' | 'content';
  /** The open offer, once loaded. */
  offer?: Pick<Offer, 'id' | 'status'> | null;
  /** The plan's preview as the content plan page has it: made, and shared with the brand. */
  preview?: { ready: boolean; released: boolean } | null;
}

/** Inbox → Decide → Content → Share. */
export function managerSteps({ page, offer, preview }: ManagerFlow): StepRailStep[] {
  const c = flowCopy.manager;
  const open = offer ? `/inbox/o/${encodeURIComponent(offer.id)}` : undefined;
  const accepted = offer?.status === 'accepted';
  const decided = accepted || offer?.status === 'declined';
  const plan = offer && accepted ? contentPlanPath(offer.id, 'manager') : undefined;
  const ready = preview?.ready === true;
  const released = preview?.released === true;
  // On the content plan the step is Content until a preview is ready, then Share.
  const current = page === 'content' ? (ready ? 'share' : 'content') : page;
  const order = ['inbox', 'decide', 'content', 'share'] as const;
  const at = order.indexOf(current);
  const happened = { inbox: true, decide: decided, content: ready, share: released };
  const to = { inbox: '/inbox', decide: open, content: plan, share: plan };
  return order.map((key, i): StepRailStep => {
    if (i === at) return { key, label: c[key], state: 'current', to: to[key], finished: key === 'share' && released };
    if (i < at && happened[key]) return { key, label: c[key], state: 'done', to: to[key] };
    // Sharing waits for a preview: until then it is ahead, even where its page can be opened.
    if (key === 'share' && !ready) return { key, label: c[key], state: 'later', to: to[key] };
    return { key, label: c[key], state: to[key] ? 'next' : 'later', to: to[key] };
  });
}
