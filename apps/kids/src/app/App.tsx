import { useEffect } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';

import { useDailyPlayCounter } from '../features/daily-play';
import { BreakReminder } from '../features/eye-health';
import { useSessionMetrics } from '../features/metrics';
import { appRoutes } from './routes';

const router = createBrowserRouter(appRoutes);

export function App() {
  useDailyPlayCounter();
  useSessionMetrics();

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
