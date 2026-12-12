import { createBrowserRouter } from 'react-router-dom';
import { brandRoutes } from '@/features/brand/routes';
import { contentRoutes } from '@/features/content/routes';
import { dealRoutes } from '@/features/deal/routes';
import { inboxRoutes } from '@/features/inbox/routes';
import { LabMatchField } from '@/viz';
import { LabUi } from './LabUi';
import { NotFound } from './NotFound';
import { OpsPlaceholder } from './OpsPlaceholder';
import { RoleEntry } from './RoleEntry';

// Builders edit only their own feature's routes.tsx; this file stays as it is.
export const router = createBrowserRouter([
  { path: '/', element: <RoleEntry /> },
  ...brandRoutes,
  ...dealRoutes,
  ...contentRoutes,
  ...inboxRoutes,
  { path: '/ops', element: <OpsPlaceholder /> },
  { path: '/lab/matchfield', element: <LabMatchField /> },
  { path: '/lab/ui', element: <LabUi /> },
  { path: '*', element: <NotFound /> },
]);
