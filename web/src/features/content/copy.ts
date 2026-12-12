// Copy for the content plan. Strings come verbatim from docs/15-content-addon.md section 5.
import type { ConceptFormat, LikenessConsent, LikenessExclusion, PostingDay } from '@shared/contracts';

export const copy = {
  title: (creator: string, brand: string) => `Content plan for ${creator} x ${brand}`,
  fallbackTitle: 'Content plan',
  due: (date: string) => `Due ${date}`,
  addOnNote: 'Content add-on. Concepts written by AI from the brief and this profile. Nothing is published.',
  // The same note while the concepts are the plain templates: nothing on the page was written by a model.
  addOnNoteTemplates: 'Content add-on. Nothing is published.',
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
  // The way out of that page, by viewer.
  toInbox: 'Open the inbox',
  toBrief: 'Write a brief',
  loadError: 'The content plan could not be loaded.',
  approveError: 'The concept could not be approved.',
  refetchError: 'The content plan could not be refreshed.',
  hook: 'Hook',
  voiceover: 'What you say',
  onScreen: 'On screen',
  caption: 'Caption',
  sound: 'Sound',
  whyItFits: 'Why it fits',
  // A card that opens: the title and the hook show first, the rest on request (the studio).
  showDetails: 'Show details',
  hideDetails: 'Hide details',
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
  title: 'AI studio',
  // What the page does, in one line. With the title it reads as one sentence: "AI studio: turn a song ...".
  statement: 'Turn a song or a deal into short clips creators can film, and preview them with consent.',
  // The three numbered sections of the page.
  sectionClips: 'Clips made here',
  sectionSong: 'Start from a song',
  sectionRoster: 'Your roster and their consent',
  sectionsNav: 'On this page',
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
  rosterEmpty: 'No creator on the roster fits this mood yet.',
  rosterError: 'The roster could not be loaded.',
  followers: (count: string) => `${count} followers`,
  // The accessible name and value of the meter on a roster card: the list comes best fit first.
  fit: 'Fit',
  fitPlace: (place: number, total: number) => `${place} of ${total}`,
} as const;

// Layer 2: the generated preview. Strings come verbatim from docs/15-content-addon.md (rule 4, section 5).
export const previewCopy = {
  generate: 'Generate preview',
  rendering: 'Rendering preview.',
  takes: 'This takes two to four minutes.',
  label: 'AI-generated preview. Fictional example. Not published.',
  saved: 'Saved run.',
  failed: 'Preview failed.',
  // A talking preview while the voice provider refuses the account (no credits, or the key).
  failedVoice: 'The voice cannot be made right now, so a talking preview cannot be made either.',
  // In the place of the control, when the manager allows a preview and the server cannot make one now.
  unavailable: 'A preview cannot be made right now.',
  retry: 'Try again',
  startError: 'The preview could not be started.',
  play: 'Play',
  pause: 'Pause',
  unmute: 'Turn sound on',
  mute: 'Turn sound off',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  seek: 'Position in the clip',
  voiceCloned: 'Voice cloned from a sample given with consent.',
  voicePlaceholder: 'AI voice placeholder. The creator records the real one.',
  // A talking clip: what the person on camera was made from.
  faceFictional: 'Fictional person. Generated face.',
  faceConsented: 'Face and voice from samples given with consent.',
  faceConsentedOnly: 'Face from a photo given with consent.',
  // The sound of a faceless clip.
  bed: 'Background sound generated by AI.',
  music: 'Song excerpt, supplied separately.',
  // The talent side sees a preview first (docs/15-content-addon.md section 15). The manager's
  // side: one line and one button, then the line that says it is done. The brand's side until then.
  onlyYou: 'Only you can see this preview.',
  // The brand's title of the preview on the stage, and the one line under it. `side` is the creator's name.
  tryTitle: 'Try before you buy',
  tryLine: (creator: string) => `A generated preview of the approved concept. ${creator}'s side shares it before anyone films.`,
  share: (brand: string) => `Share with ${brand}`,
  shared: (brand: string) => `Shared with ${brand}.`,
  shareError: 'The preview could not be shared.',
  waitingFor: (manager: string) => `Waiting for ${manager} to share the preview.`,
} as const;

// Likeness and consent (docs/15-content-addon.md section 15). Checked against docs/16-copy-rules.md
// and the no-ai-slop skill. The three sentences of `allows` say what a level permits; the one for
// `licensed` also says that this demo makes no such clip.
export const likenessCopy = {
  title: 'Likeness and consent',
  // The tag on a roster card, and the three options of the level.
  level: { none: 'No AI use', preview: 'Previews only', licensed: 'Licensed clips' } satisfies Record<LikenessConsent, string>,
  levelLabel: 'Consent level',
  allows: {
    none: 'No generated face or voice. Concepts only.',
    preview: 'Generated previews of approved concepts. Never published.',
    licensed: 'Clips a brand may publish, each one approved by you first. Not available in this demo.',
  } satisfies Record<LikenessConsent, string>,
  onFile: 'On file',
  face: 'Face reference',
  faceFictional: 'Generated portrait of a fictional profile.',
  faceConsented: 'Photo given with consent.',
  voice: 'Voice sample',
  voiceGiven: 'Sample given with consent.',
  notOnFile: 'Not on file.',
  notFor: 'Not for',
  category: { alcohol: 'Alcohol', gambling: 'Gambling', politics: 'Politics', tobacco: 'Tobacco', crypto: 'Crypto' } satisfies Record<LikenessExclusion, string>,
  until: 'Valid until',
  untilNote: 'Empty means no end date.',
  untilPassed: 'This date has passed. The level counts as no AI use.',
  clearDate: 'Clear the date',
  example: 'Example. Fictional profile.',
  changed: (date: string) => `Last changed ${date}.`,
  saveError: 'The change could not be saved.',
  loadError: 'The consent records could not be loaded.',
  // The header row above the roster: a counted number, then one of these.
  counts: {
    preview: (n: number) => (n === 1 ? 'allows previews' : 'allow previews'),
    licensed: () => 'licensed',
    none: () => 'no AI use',
  } satisfies Record<LikenessConsent, (n: number) => string>,
  showAll: (total: number) => `Show all ${total}`,
  showFits: (fits: number) => `Show the ${fits} that fit`,
  rosterTitleAll: 'All creators on your roster',
  // Read before the tag by a screen reader: the button on a card opens that creator's record.
  open: (name: string) => `Likeness and consent for ${name}:`,
  // The content plan: in place of the control that starts a talking preview, and beside a preview that plays.
  blocked: (name: string) => `The consent on record for ${name} allows no generated face or voice.`,
  blockedWhere: 'It is set on the studio roster.',
  openRoster: 'Open the roster',
  onRecord: {
    none: 'Consent on record: no AI use.',
    preview: 'Consent on record: previews only.',
    licensed: 'Consent on record: licensed clips.',
  } satisfies Record<LikenessConsent, string>,
} as const;

// The wall of clips (the studio, the creator's page). Checked against docs/16-copy-rules.md.
export const wallCopy = {
  kindLabel: 'Kind of clip',
  kinds: { all: 'All', talking: 'Talking', faceless: 'Faceless' },
  brandLabel: 'Brand',
  count: (n: number) => (n === 1 ? '1 clip' : `${n} clips`),
  empty: 'No clips here yet.',
  emptyBody: 'A clip appears here when a preview is generated on a deal.',
  emptyFilter: 'No clips match this filter.',
  error: 'The clips could not be loaded.',
  // The accessible name of a tile: it opens the clip.
  open: (title: string, who: string, brand: string | null) => `Open the clip ${title}${who && who !== title ? `, ${who}` : ''}${brand ? ` for ${brand}` : ''}`,
  for: (brand: string) => `for ${brand}`,
  openPlan: "Open the deal's content plan",
  clip: 'Clip',
} as const;

// Posting times (docs/15-content-addon.md section 22). Checked against docs/16-copy-rules.md. The
// two notes say where a suggestion comes from; neither claims a measurement.
export const postingCopy = {
  title: 'When to post',
  zone: 'Romanian time',
  days: { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' } satisfies Record<PostingDay, string>,
  range: (from: string, to: string) => `${from} to ${to}`,
  noteAi: 'Suggested by AI from the profile and the brief. Not measured: this demo has no audience data.',
  noteRule: (platform: string) => `A general rule of thumb for ${platform}, the same for every creator. Not measured: this demo has no audience data.`,
  error: 'The posting times could not be loaded.',
} as const;
