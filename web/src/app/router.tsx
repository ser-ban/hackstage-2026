import { createBrowserRouter } from 'react-router-dom';
import { brandRoutes } from '@/features/brand/routes';
import { contentRoutes } from '@/features/content/routes';
import { creatorRoutes } from '@/features/creator/routes';
import { dealRoutes } from '@/features/deal/routes';
import { inboxRoutes } from '@/features/inbox/routes';
import { LabMatchField } from '@/viz';
import { FilmPage } from './FilmPage';
import { LabUi } from './LabUi';
import { NotFound } from './NotFound';
import { pageTitle } from './page-title';
import { OpsPage } from './ops';
import { RoleEntry } from './RoleEntry';

// Builders edit only their own feature's routes.tsx; this file stays as it is.
export const router = createBrowserRouter([
  { path: '/', element: <RoleEntry /> },
  ...brandRoutes,
  ...dealRoutes,
  ...contentRoutes,
  ...creatorRoutes,
  ...inboxRoutes,
  { path: '/film', element: <FilmPage /> },
  { path: '/ops', element: <OpsPage /> },
  { path: '/lab/matchfield', element: <LabMatchField /> },
  { path: '/lab/ui', element: <LabUi /> },
  { path: '*', element: <NotFound /> },
]);

// The document title follows the route: the product name, then the screen name.
const applyTitle = (pathname: string) => {
  document.title = pageTitle(pathname);
};
applyTitle(router.state.location.pathname);
router.subscribe((state) => applyTitle(state.location.pathname));
