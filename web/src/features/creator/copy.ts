// Copy for the creator's page. Checked against docs/16-copy-rules.md and the no-ai-slop skill.
import { APP_NAME } from '@shared/constants';

export const copy = {
  whoAreYou: 'Who are you?',
  independent: 'Independent',
  managedBy: (manager: string) => `Managed by ${manager}`,
  noCreators: 'No creator has an offer yet.',
  loadError: 'The offers could not be loaded.',

  offers: 'Your offers',
  offersEmpty: 'No offers yet.',
  youReceive: 'You receive',
  // Under the receipt of an offer nobody has agreed to, or that was declined: the amount is not money on its way.
  youWouldReceive: 'You would receive',
  youWouldHaveReceived: 'You would have received',
  // The lines of the receipt, in the creator's own voice (the inbox's is the manager's).
  money: 'The money',
  amount: { brand_offers: 'Brand offers', brand_offered: 'Brand offered', your_counter: 'Counter', agreed: 'Agreed' },
  commission: (manager: string, pct: number) => `${manager} commission (${pct}%)`,
  tax: (pct: number) => `Income tax withheld at source (${pct}%)`,
  openInInbox: 'Open in the inbox',
  // Read before the brand by a screen reader: the row shows what you receive from this offer.
  showMoney: (brand: string) => `Show the money of the offer from ${brand}`,

  consent: 'Your likeness and consent',
  setBy: (manager: string) => `Set by ${manager}.`,
  setByYou: 'You set this yourself.',
  consentUnread: 'Your consent record is not available here yet.',
  consentError: 'The consent record could not be loaded.',

  ideas: 'Ideas for you',
  ideasEmpty: 'No ideas yet. Concepts are written when an offer is accepted.',
  ideasFor: (brand: string) => `For ${brand}`,
  ideasError: 'The concepts could not be loaded.',
  openPlan: 'Open the content plan',
  clips: 'Your clips',
  clipsEmpty: 'No clips yet.',

  // The six things docs/18-dna.md says a creator gets, in its own words: the tag at the end of
  // the section that delivers each one.
  dna: {
    education: 'Education',
    recurring: 'Recurring revenue',
    speed: 'Speed',
    control: 'Control',
    revisions: 'Less revisions',
    ideas: 'Ideas and templates',
  },

  // Speed: how long an offer waited for its answer.
  answeredIn: (time: string) => `Answered in ${time}`,
  notAnswered: 'Not answered yet',

  // Education: a short explanation where the number is. The tax sentence follows decision B7.
  whyTax: (pct: number) =>
    `Why ${pct}%: on a copyright-assignment contract, income tax is 10% of 60% of the fee, withheld at source by ${APP_NAME}, the payer of the fee. Applies when the fee is copyright income. Social contributions not included. Worked out from a template. Not legal or tax advice.`,
  whyCompany: (manager: string | null) =>
    manager
      ? `Why no tax line: ${manager}'s company invoices ${APP_NAME}, so nothing is withheld from this amount. The commission is what ${manager} keeps.`
      : `Why no tax line: a company invoices ${APP_NAME}, so nothing is withheld from this amount.`,
  whyAuthority: 'Followers count who could see a post. Authority is how much they act on it. A brand can sort its shortlist by Authority.',

  // Recurring revenue, as far as single deals go.
  earned: 'What you have earned',
  earnedTotal: 'From accepted deals',
  earnedDeals: (n: number) => (n === 1 ? '1 deal' : `${n} deals`),
  earnedEmpty: 'Nothing yet. An accepted offer shows here.',
  earnedRepeat: (brands: number) =>
    brands === 0 ? 'No brand has booked you twice yet.' : brands === 1 ? 'One brand has booked you more than once.' : `${brands} brands have booked you more than once.`,
  earnedNote: 'Recurring revenue is the same brand booking you again. This demo has single deals only, no series deal.',

  // Less revisions.
  approvedFirst: 'One concept is approved before anyone films.',

  // Ideas and templates: the formats of the studio's own clips, counted.
  formats: 'Formats used most in the studio',
  formatsNote: (n: number) => `Counted from the ${n} example clips made in the studio. Not market data.`,
  formatClips: (n: number) => (n === 1 ? '1 clip' : `${n} clips`),
  formatOpen: (format: string) => `See an example of ${format}`,

  numbers: 'Your numbers',
  followers: 'Followers',
  engagement: 'Engagement',
  authority: 'Authority',
  authorityLine: 'How much your audience acts on what you post.',
} as const;
