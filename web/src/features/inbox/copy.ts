// Copy for the inbox. Strings come verbatim from docs/02-product.md (B0, B1).
// Marks such as {diff} are filled with `Money` components by `fill()`.
import { APP_NAME } from '@shared/constants';
import { formatCount } from '@shared/format';
import type { GroupKey, ListFilter } from './view';

export const copy = {
  // B0, the list
  tabIndependents: 'Independents',
  /** "Velar Music. 13 artists and 10 creators on the roster. Example."; a kind with none is left out. */
  managerHeader: (manager: string, roster: { artist: number; creator: number }) => {
    const artists = roster.artist === 1 ? '1 artist' : `${formatCount(roster.artist)} artists`;
    const creators = roster.creator === 1 ? '1 creator' : `${formatCount(roster.creator)} creators`;
    const who = roster.artist > 0 && roster.creator > 0 ? `${artists} and ${creators}` : roster.artist > 0 ? artists : creators;
    return `${manager}. ${who} on the roster. Example.`;
  },
  independentsNote:
    'Demo view: every profile without a manager, together. In the product each creator has their own inbox.',
  groups: {
    new: 'New',
    waiting: 'Waiting on brand',
    accepted: 'Accepted',
    declined: 'Declined',
  } satisfies Record<GroupKey, string>,
  empty: 'No offers yet. They appear here the moment a brand sends one.',
  // What failed, named, as the other pages do (the retry stands beside it).
  offersError: 'Could not load the offers.',
  offerError: 'Could not load this offer.',
  pageError: 'Could not load the page data.',
  unread: 'Unread',
  // The list while no offer is open (docs/07-design.md section 9). The style sets the title, the
  // filters and the chips in capitals.
  title: 'Inbox',
  /** The small question beside the title: whose inbox this is. Its answers are the three views. */
  whoAreYou: 'Who are you?',
  filterGroup: 'Filter by status',
  // On a row that arrived while the list was open, for ten seconds (the status pill's own word).
  live: 'Live',
  filters: { all: 'All', new: 'New', accepted: 'Accepted', declined: 'Declined' } satisfies Record<ListFilter, string>,
  /** The chip on a row. A countered offer keeps the word the status pill already uses. */
  chips: { new: 'New', waiting: 'Countered', accepted: 'Accepted', declined: 'Declined' } satisfies Record<GroupKey, string>,
  emptyList: 'No offers here yet.',

  // B1, the offer detail
  back: 'Back to the inbox',
  briefHeading: 'The brief',
  messageHeading: (brand: string) => `Message from ${brand}`,
  termsHeading: 'Terms',
  termsDeliverable: 'Deliverable',
  termsDue: 'Due date',
  fitHeading: (name: string) => `Why ${name} fits`,
  breakdownHeading: 'The money',
  breakdown: {
    brand_offers: 'Brand offers',
    brand_offered: 'Brand offered',
    your_counter: 'Your counter',
    agreed: 'Agreed',
    commission: (pct: number) => `Your commission is ${pct}%`,
    tax: (pct: number) => `Income tax withheld at source (${pct}%)`,
    receives: (name: string) => `${name} receives`,
    // Decision B14: the product is the payer of the fee; the company invoices it.
    noteCompany: `Your company invoices ${APP_NAME}. No withholding.`,
    noteIndividual: `Copyright-assignment contract with ${APP_NAME} (template). Example for an individual with no company.`,
    // The limits of the 6% (decision B7), as a second line of the note.
    noteIndividualLimits: `Applies when the fee is copyright income. Withheld by ${APP_NAME}, the payer of the fee. Social contributions not included.`,
  },
  priceCheck: {
    below: {
      rate_card: '{diff} under the rate card (from {anchor}). Suggested counter: {suggested}.',
      estimate: '{diff} under the estimate. Suggested counter: {suggested}.',
    },
    meets: { rate_card: 'Meets the rate card.', estimate: 'Within the estimate.' },
    above: { rate_card: 'Above the rate card.', estimate: 'Above the estimate.' },
  },
  actions: {
    accept: 'Accept',
    counter: 'Counter',
    decline: 'Decline',
    counterLabel: 'Your counter',
    sendCounter: 'Send counter',
    cancelCounter: 'Cancel',
    addNote: 'Add a note',
    noteLabel: 'Note (optional)',
    // The next step after an acceptance: the content plan, as the bar's one button.
    planContent: 'Plan the content',
  },
  declineDialog: {
    title: 'Decline this offer?',
    body: 'The brand sees it at once. This cannot be undone.',
    confirm: 'Decline',
    keep: 'Keep it',
  },
  statusLine: {
    countered: 'Countered. Waiting on the brand.',
    accepted: `Accepted. ${APP_NAME} prepares the paperwork (template in this demo).`,
    declined: 'Declined.',
    declinedByBrand: 'Declined by the brand.',
  },
  // The contract template of an accepted offer, the same paper the brand opens from its booking summary.
  previewContract: 'Preview contract',
  notFound: 'This offer does not exist.',
  actionFailed: 'Could not reach the server. Check the connection and try again.',
} as const;
