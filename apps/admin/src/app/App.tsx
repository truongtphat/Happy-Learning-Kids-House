import { createBrowserRouter, RouterProvider } from 'react-router';

import { DashboardScreen } from '../features/dashboard/DashboardScreen';

const router = createBrowserRouter([{ path: '/', element: <DashboardScreen /> }]);

export function App() {
  return <RouterProvider router={router} />;
}
