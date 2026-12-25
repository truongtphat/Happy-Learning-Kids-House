import type { RouteObject } from 'react-router';

import { ArtCornerScreen } from '../features/art-corner/ArtCornerScreen';
import { DashboardScreen } from '../features/dashboard/DashboardScreen';
import { LessonDetailScreen } from '../features/lessons/LessonDetailScreen';
import { LessonListScreen } from '../features/lessons/LessonListScreen';
import { NewLessonScreen } from '../features/lessons/NewLessonScreen';
import { VersionScreen } from '../features/lessons/VersionScreen';
import { MediaLibraryScreen } from '../features/media/MediaLibraryScreen';
import { SignInSafetyScreen } from '../features/session/SignInSafetyScreen';
import { SignInScreen } from '../features/session/SignInScreen';
import { VoiceListScreen } from '../features/voices/VoiceListScreen';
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
    children: [
      { index: true, element: <DashboardScreen /> },
      { path: 'lessons', element: <LessonListScreen /> },
      { path: 'lessons/new', element: <NewLessonScreen /> },
      { path: 'lessons/:lessonId', element: <LessonDetailScreen /> },
      { path: 'lessons/:lessonId/versions/:version', element: <VersionScreen /> },
      { path: 'voices', element: <VoiceListScreen /> },
      { path: 'media', element: <MediaLibraryScreen /> },
      { path: 'sign-in-safety', element: <SignInSafetyScreen /> },
      { path: 'art-corner', element: <ArtCornerScreen /> },
      {
        path: 'scenes',
        hydrateFallbackElement: <></>,
        lazy: async () => ({
          Component: (await import('../features/scenes/list/ScenesScreen')).ScenesScreen,
        }),
      },
      {
        path: 'scenes/:sceneId',
        hydrateFallbackElement: <></>,
        lazy: async () => ({
          Component: (await import('../features/scenes/editor/SceneEditorScreen'))
            .SceneEditorScreen,
        }),
      },
    ],
  },
];
