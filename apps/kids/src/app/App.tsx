import { createBrowserRouter, RouterProvider } from 'react-router';

import { WelcomeScreen } from '../features/welcome/WelcomeScreen';

const router = createBrowserRouter([{ path: '/', element: <WelcomeScreen /> }]);

export function App() {
  return <RouterProvider router={router} />;
}
