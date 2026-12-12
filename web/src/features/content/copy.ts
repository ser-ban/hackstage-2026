// Copy for the content plan. Strings come verbatim from docs/15-content-addon.md section 5.
import type { ConceptFormat } from '@shared/contracts';

export const copy = {
  title: (creator: string, brand: string) => `Content plan for ${creator} x ${brand}`,
  fallbackTitle: 'Content plan',
  due: (date: string) => `Due ${date}`,
  addOnNote: 'Content add-on. Concepts written by AI from the brief and this profile. Nothing is published.',
  loading: 'Writing three concepts for this deal.',
  fallbackBanner: 'Showing standard concepts from the plain templates.',
  approve: 'Approve this concept',
  approvedBy: (name: string) => `Approved by ${name}`,
  mediaSwitch: 'Allow an AI-generated preview for this deal',
  mediaSwitchNote: 'Off by default. Some labels do not use AI-generated media; the strategy works without it.',
  mediaStrategyOnly: 'Strategy only. The manager has not allowed generated media.',
  mediaPreviewAllowed: 'The manager allows a generated preview.',
  mediaError: 'The setting could not be saved.',
  notAccepted: 'The content plan opens when the offer is accepted.',
  notFound: 'This offer could not be found.',
  loadError: 'The content plan could not be loaded.',
  approveError: 'The concept could not be approved.',
  refetchError: 'The content plan could not be refreshed.',
  hook: 'Hook',
  onScreen: 'On screen',
  caption: 'Caption',
  sound: 'Sound',
  whyItFits: 'Why it fits',
  backBrand: 'Back to the campaign',
  backManager: 'Back to the offer',
} as const;

export const formatLabel: Record<ConceptFormat, string> = {
  pov: 'Point of view',
  product_in_hand: 'Product in hand',
  day_in_life: 'Day in the life',
  before_after: 'Before and after',
  text_overlay: 'Text on screen',
};
