import { createBrowserRouter, RouterProvider } from 'react-router';

import { BreakReminder } from '../features/eye-health';
import { appRoutes } from './routes';

const router = createBrowserRouter(appRoutes);

export function App() {
  return (
    <>
      <RouterProvider router={router} />
      <BreakReminder />
    </>
  );
}
