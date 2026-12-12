import type { RouteObject } from 'react-router-dom';
import { ContentPlanPage } from './ContentPlanPage';
import { StudioPage } from './StudioPage';

export const contentRoutes: RouteObject[] = [
  { path: '/deal/:offerId/content', element: <ContentPlanPage /> },
  { path: '/studio', element: <StudioPage /> },
];
