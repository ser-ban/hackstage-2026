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
  inputs: 'Inputs',
  productPhoto: (brand: string) => `Product photo from ${brand}.`,
  voiceSample: 'Voice sample, given with consent.',
  notAccepted: 'The content plan opens when the offer is accepted.',
  notFound: 'This offer does not exist.',
  loadError: 'The content plan could not be loaded.',
  approveError: 'The concept could not be approved.',
  refetchError: 'The content plan could not be refreshed.',
  hook: 'Hook',
  voiceover: 'What you say',
  onScreen: 'On screen',
  caption: 'Caption',
  sound: 'Sound',
  whyItFits: 'Why it fits',
  backBrand: 'Open the campaign',
  backManager: 'Open the offer',
} as const;

export const formatLabel: Record<ConceptFormat, string> = {
  pov: 'Point of view',
  product_in_hand: 'Product in hand',
  day_in_life: 'Day in the life',
  before_after: 'Before and after',
  text_overlay: 'Text on screen',
  dance: 'Dance',
  transition: 'Transition',
  get_ready: 'Get ready',
  talk_to_camera: 'Talk to camera',
};

// The song studio. Strings come verbatim from docs/15-content-addon.md section 10.
export const studioCopy = {
  title: 'Song studio',
  lead: 'Three clip concepts creators can film with one song.',
  notice:
    "Demo with a Global Records artist, within the event's rules. INNA has not taken part. Nothing is published.",
  artist: 'Artist',
  label: 'Label',
  song: 'Song',
  mood: 'Mood',
  language: 'Concept language',
  output: 'Output',
  strategyOnly: 'Strategy only',
  strategyAndPreview: 'Strategy and an AI-generated preview',
  submit: 'Write the strategy',
  findCreators: 'Find creators for this song',
  loading: 'Writing three concepts for this song.',
  fallbackBanner: 'Showing standard concepts from the plain templates.',
  error: 'The strategy could not be written.',
  resultTitle: (song: string) => `Concepts for ${song}`,
  resultNote: 'Creators film these with the song. No concept shows the artist.',
  rosterTitle: 'Creators on your roster who fit this song',
  rosterNote: (manager: string) => `From ${manager}'s example roster. No prices on this screen.`,
  rosterEmpty: 'No creator on the roster fits this mood yet.',
  rosterError: 'The roster could not be loaded.',
  followers: (count: string) => `${count} followers`,
} as const;

// Layer 2: the generated preview. Strings come verbatim from docs/15-content-addon.md (rule 4, section 5).
export const previewCopy = {
  generate: 'Generate preview',
  rendering: 'Rendering preview.',
  takes: 'This takes two to four minutes.',
  label: 'AI-generated preview. Fictional example. Not published.',
  saved: 'Saved run.',
  failed: 'Preview failed.',
  retry: 'Try again',
  startError: 'The preview could not be started.',
  soundOn: 'Sound on',
  soundOff: 'Sound off',
  voiceCloned: 'Voice cloned from a sample given with consent.',
  voicePlaceholder: 'AI voice placeholder. The creator records the real one.',
  // A talking clip: what the person on camera was made from.
  faceFictional: 'Fictional person. Generated face.',
  faceConsented: 'Face and voice from samples given with consent.',
  faceConsentedOnly: 'Face from a photo given with consent.',
} as const;
