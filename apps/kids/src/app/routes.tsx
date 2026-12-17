import { Navigate, type RouteObject } from 'react-router';

import { IslandScreen } from '../features/island/IslandScreen';
import { WelcomeScreen } from '../features/welcome/WelcomeScreen';
import { WorldMapScreen } from '../features/world-map/WorldMapScreen';

export const appRoutes: RouteObject[] = [
  { path: '/', element: <WelcomeScreen /> },
  { path: '/map', element: <WorldMapScreen /> },
  { path: '/island/:islandId', element: <IslandScreen /> },
  {
    path: '/lesson/:lessonId',
    lazy: async () => {
      const { LessonPlayerScreen } = await import('../features/lesson-player');
      return { Component: LessonPlayerScreen };
    },
  },
  { path: '*', element: <Navigate to="/" replace /> },
];
