import type { RouteObject } from 'react-router-dom';
import { CreatorPage } from './CreatorPage';

export const creatorRoutes: RouteObject[] = [{ path: '/creator', element: <CreatorPage /> }];
