import type { RouteObject } from 'react-router-dom';
import { BrandPlaceholderPage } from './BrandPlaceholderPage';

export const brandRoutes: RouteObject[] = [
  { path: '/brand', element: <BrandPlaceholderPage /> },
  { path: '/brand/c/:campaignId', element: <BrandPlaceholderPage /> },
];
