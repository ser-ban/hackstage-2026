import type { RouteObject } from 'react-router-dom';
import { CampaignPage } from './CampaignPage';
import { ComposerPage } from './ComposerPage';

export const brandRoutes: RouteObject[] = [
  { path: '/brand', element: <ComposerPage /> },
  { path: '/brand/c/:campaignId', element: <CampaignPage /> },
];
