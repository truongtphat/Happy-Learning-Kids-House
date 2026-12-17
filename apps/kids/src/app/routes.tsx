import { Navigate, type RouteObject } from 'react-router';

import { WelcomeScreen } from '../features/welcome/WelcomeScreen';

export const appRoutes: RouteObject[] = [
  { path: '/', element: <WelcomeScreen /> },
  {
    path: '/map',
    lazy: async () => {
      const { WorldMapScreen } = await import('../features/world-map/WorldMapScreen');
      return { Component: WorldMapScreen };
    },
  },
  {
    path: '/island/:islandId',
    lazy: async () => {
      const { IslandScreen } = await import('../features/island/IslandScreen');
      return { Component: IslandScreen };
    },
  },
  {
    path: '/lesson/:lessonId',
    lazy: async () => {
      const { LessonPlayerScreen } = await import('../features/lesson-player');
      return { Component: LessonPlayerScreen };
    },
  },
  { path: '*', element: <Navigate to="/" replace /> },
];
