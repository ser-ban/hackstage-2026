import type { RouteObject } from 'react-router-dom';
import { InboxPlaceholderPage } from './InboxPlaceholderPage';

export const inboxRoutes: RouteObject[] = [
  { path: '/inbox', element: <InboxPlaceholderPage /> },
  { path: '/inbox/o/:offerId', element: <InboxPlaceholderPage /> },
];
