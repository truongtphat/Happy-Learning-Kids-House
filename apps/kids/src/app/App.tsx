import { useEffect } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';

import { BreakReminder } from '../features/eye-health';
import { appRoutes } from './routes';

const router = createBrowserRouter(appRoutes);

export function App() {
  useEffect(() => {
    void import('../features/sync').then((sync) => sync.startSyncScheduler());
  }, []);

  return (
    <>
      <RouterProvider router={router} />
      <BreakReminder />
    </>
  );
}
