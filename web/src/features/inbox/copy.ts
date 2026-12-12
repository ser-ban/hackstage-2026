// Copy for the inbox. Strings come verbatim from docs/02-product.md (B0, B1).
import { formatCount } from '@shared/format';
import type { GroupKey } from './view';

export const copy = {
  /** Page title for assistive technology; the top bar already shows the word. */
  title: 'Inbox',
  tabIndependents: 'Independents',
  managerHeader: (manager: string, rosterCount: number) =>
    `${manager}. ${formatCount(rosterCount)} on the roster. Example.`,
  independentsNote:
    'Demo view: every profile without a manager, together. In the product each creator has their own inbox.',
  groups: {
    new: 'New',
    waiting: 'Waiting on brand',
    accepted: 'Accepted',
    declined: 'Declined',
  } satisfies Record<GroupKey, string>,
  empty: 'No offers yet. They appear here the moment a brand sends one.',
  unread: 'Unread',
} as const;
