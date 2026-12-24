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
    path: '/parent',
    lazy: async () => {
      const { ParentArea } = await import('../features/parent/ParentArea');
      return { Component: ParentArea };
    },
  },
  {
    path: '/who',
    lazy: async () => {
      const { ProfilePicker } = await import('../features/parent/ProfilePicker');
      return { Component: ProfilePicker };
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
    path: '/path',
    lazy: async () => {
      const { MyPathScreen } = await import('../features/my-path/MyPathScreen');
      return { Component: MyPathScreen };
    },
  },
  {
    path: '/lesson/:lessonId',
    lazy: async () => {
      const { LessonPlayerScreen } = await import('../features/lesson-player');
      return { Component: LessonPlayerScreen };
    },
  },
  {
    path: '/draw',
    lazy: async () => {
      const { ArtCornerScreen } = await import('../features/art-corner/ArtCornerScreen');
      return { Component: ArtCornerScreen };
    },
  },
  {
    path: '/draw/new/:pictureId/:drawingId',
    lazy: async () => {
      const { DrawingScreen } = await import('../features/art-corner/desk/DrawingScreen');
      return { Component: DrawingScreen };
    },
  },
  {
    path: '/draw/:drawingId',
    lazy: async () => {
      const { DrawingScreen } = await import('../features/art-corner/desk/DrawingScreen');
      return { Component: DrawingScreen };
    },
  },
  {
    path: '/rewards',
    lazy: async () => {
      const { RewardsScreen } = await import('../features/rewards/RewardsScreen');
      return { Component: RewardsScreen };
    },
  },
  {
    path: '/preview',
    lazy: async () => {
      const { PreviewScreen } = await import('../features/preview/PreviewScreen');
      return { Component: PreviewScreen };
    },
  },
  {
    path: '/time-up',
    lazy: async () => {
      const { TimeUpScreen } = await import('../features/time-limit/TimeUpScreen');
      return { Component: TimeUpScreen };
    },
  },
  {
    path: '/try',
    lazy: async () => {
      const { TryScreen } = await import('../features/access/TryScreen');
      return { Component: TryScreen };
    },
  },
  {
    path: '/waiting',
    lazy: async () => {
      const { WaitingScreen } = await import('../features/access/WaitingScreen');
      return { Component: WaitingScreen };
    },
  },
  {
    path: '/renew',
    lazy: async () => {
      const { RenewScreen } = await import('../features/access/RenewScreen');
      return { Component: RenewScreen };
    },
  },
  {
    path: '/open',
    lazy: async () => {
      const { OpenDeviceScreen } = await import('../features/access/OpenDeviceScreen');
      return { Component: OpenDeviceScreen };
    },
  },
  { path: '*', element: <Navigate to="/" replace /> },
];
