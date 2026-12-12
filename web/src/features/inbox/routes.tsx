import type { RouteObject } from 'react-router-dom';
import { InboxLayout } from './InboxLayout';
import { OfferDetail } from './OfferDetail';

// One layout route: the list and its poll stay mounted when an offer is opened.
export const inboxRoutes: RouteObject[] = [
  {
    path: '/inbox',
    element: <InboxLayout />,
    children: [
      { index: true, element: null },
      { path: 'o/:offerId', element: <OfferDetail /> },
    ],
  },
];
