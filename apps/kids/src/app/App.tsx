import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';

import { IslandScreen } from '../features/island/IslandScreen';
import { LessonScreen } from '../features/lesson/LessonScreen';
import { WelcomeScreen } from '../features/welcome/WelcomeScreen';
import { WorldMapScreen } from '../features/world-map/WorldMapScreen';

export const appRoutes = [
  { path: '/', element: <WelcomeScreen /> },
  { path: '/map', element: <WorldMapScreen /> },
  { path: '/island/:islandId', element: <IslandScreen /> },
  { path: '/lesson/:lessonId', element: <LessonScreen /> },
  { path: '*', element: <Navigate to="/" replace /> },
];

const router = createBrowserRouter(appRoutes);

export function App() {
  return <RouterProvider router={router} />;
}
