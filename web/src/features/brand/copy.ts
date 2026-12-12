// Copy for the brand surface. Strings come verbatim from docs/02-product.md and docs/08-match-field.md.
import { formatCount } from '@shared/format';

export const copy = {
  // A0
  heading: 'Write a brief. See who fits and why.',
  textLabel: 'Your brief',
  textPlaceholder: 'What are you promoting, to whom, on which platform, in which cities, and roughly what can you spend?',
  submit: 'Find who fits',
  submitHint: 'A sentence or two is enough.',
  samplesLabel: 'Sample briefs',
  templatesLabel: 'Start from a template',
  fillBrackets: 'Fill in the brackets.',
  parsedBrief: 'Parsed brief',
  cancel: 'Cancel',
  // A1 failures
  notABrief: 'That does not read like a brief. Tell us what you are promoting, to whom, and roughly what you can spend.',
  noCandidates: 'No profile fits this brief. Edit the brief and try again.',
  network: 'Could not reach the server. Check the connection and try again.',
  retry: 'Retry',
  pageDataError: 'Could not load the page data.',
  // Brief chips
  slotProduct: 'Product',
  slotAudience: 'Audience',
  slotPlatforms: 'Platforms',
  slotCities: 'Cities',
  slotBudget: 'Budget',
  slotNiches: 'Niches',
  platformNames: { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' },
  briefAttribution: 'Your brief',
  // Candidate panel and receipt (08 section 2.2)
  candidatePanel: (i: number, c: number, handle: string, platform: string, followers: string, niche: string) =>
    `Candidate ${i} of ${c}: @${handle}, ${platform}, ${followers}, ${niche}`,
  receipt: (w: number, c: number, t: number) => `${formatCount(w)} chosen. ${formatCount(c)} compared. ${formatCount(t)} searched.`,
  // A2
  editBrief: 'Edit brief',
  budgetPrefix: 'Budget',
  budgetSuffix: '.',
  listHeading: 'Who fits (example roster)',
  tabBookable: 'Bookable now',
  tabIndex: 'Also fits, from the open index',
  thin: 'Thin coverage for this brief. These are the closest matches, not good ones.',
  none: 'Outside what this roster covers. These are the closest profiles by audience.',
  fallback: 'Ranked by the plain matcher. AI reasons are unavailable right now.',
  cached: 'Saved result for this sample brief.',
  refetchError: 'Could not refresh the shortlist.',
  managedBy: (name: string) => `Managed by ${name}`,
  independent: 'Independent',
  rangeTo: 'to',
  example: 'Example. Fictional profile.',
  addToOffer: 'Add to offer',
  disclosure: 'Reasons marked AI are generated from profile data and can be wrong.',
  // Tracker-only
  offersHeading: 'Offers',
  otherBrowser: 'This campaign was started in another browser.',
  newBrief: 'Write a brief',
  offersError: 'Could not load the offers.',
} as const;
