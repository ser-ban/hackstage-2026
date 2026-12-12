import type { RouteObject } from 'react-router-dom';
import { DealPlaceholderPage } from './DealPlaceholderPage';

export const dealRoutes: RouteObject[] = [{ path: '/brand/c/:campaignId/summary', element: <DealPlaceholderPage /> }];
