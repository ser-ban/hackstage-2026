// Copy for the creator's page. Checked against docs/16-copy-rules.md and the no-ai-slop skill.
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

  numbers: 'Your numbers',
  followers: 'Followers',
  engagement: 'Engagement',
  authority: 'Authority',
  authorityLine: 'How much your audience acts on what you post.',
} as const;
