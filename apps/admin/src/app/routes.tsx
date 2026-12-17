import type { RouteObject } from 'react-router';

import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { SignInScreen } from '../features/session/SignInScreen';
import { AppLayout } from './AppLayout';
import { RequireStaff } from './RequireStaff';

// Later admin cards add their screens as children of the protected layout.
export const appRoutes: RouteObject[] = [
  { path: '/sign-in', element: <SignInScreen /> },
  {
    path: '/',
    element: (
      <RequireStaff>
        <AppLayout />
      </RequireStaff>
    ),
    children: [{ index: true, element: <DashboardScreen /> }],
  },
];
