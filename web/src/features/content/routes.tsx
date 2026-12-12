import type { RouteObject } from 'react-router-dom';
import { ContentPlanPage } from './ContentPlanPage';

export const contentRoutes: RouteObject[] = [{ path: '/deal/:offerId/content', element: <ContentPlanPage /> }];
