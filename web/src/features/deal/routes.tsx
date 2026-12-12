import type { RouteObject } from 'react-router-dom';
import { DealPage } from './DealPage';

export const dealRoutes: RouteObject[] = [{ path: '/brand/c/:campaignId/summary', element: <DealPage /> }];
