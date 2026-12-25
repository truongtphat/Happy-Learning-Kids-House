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
    path: '/connect',
    hydrateFallbackElement: <></>,
    lazy: async () => ({
      Component: (await import('../features/ai-access/access/ConnectScreen')).ConnectScreen,
    }),
  },
  {
    path: '/request-access',
    hydrateFallbackElement: <></>,
    lazy: async () => ({
      Component: (await import('../features/ai-access/access/RequestAccessScreen'))
        .RequestAccessScreen,
    }),
  },
  {
    path: '/new-password',
    hydrateFallbackElement: <></>,
    lazy: async () => ({
      Component: (await import('../features/ai-access/access/NewPasswordScreen')).NewPasswordScreen,
    }),
  },
  {
    path: '/',
    element: (
      <RequireStaff>
        <AppLayout />
      </RequireStaff>
    ),
    children: [
      { index: true, element: <DashboardScreen /> },
      {
        path: 'inbox',
        hydrateFallbackElement: <></>,
        lazy: async () => ({
          Component: (await import('../features/inbox/InboxScreen')).InboxScreen,
        }),
      },
      {
        path: 'inbox/:proposalId',
        hydrateFallbackElement: <></>,
        lazy: async () => ({
          Component: (await import('../features/inbox/ProposalScreen')).ProposalScreen,
        }),
      },
      {
        path: 'inbox/lessons/:lessonId/:version',
        hydrateFallbackElement: <></>,
        lazy: async () => ({
          Component: (await import('../features/inbox/InboxLessonScreen')).InboxLessonScreen,
        }),
      },
      { path: 'lessons', element: <LessonListScreen /> },
      { path: 'lessons/new', element: <NewLessonScreen /> },
      { path: 'lessons/:lessonId', element: <LessonDetailScreen /> },
      { path: 'lessons/:lessonId/versions/:version', element: <VersionScreen /> },
      { path: 'voices', element: <VoiceListScreen /> },
      { path: 'media', element: <MediaLibraryScreen /> },
      { path: 'sign-in-safety', element: <SignInSafetyScreen /> },
      { path: 'art-corner', element: <ArtCornerScreen /> },
      {
        path: 'ai-access',
        hydrateFallbackElement: <></>,
        lazy: async () => ({
          Component: (await import('../features/ai-access/access/AiAccessLayout')).AiAccessLayout,
        }),
        children: [
          {
            index: true,
            hydrateFallbackElement: <></>,
            lazy: async () => ({
              Component: (await import('../features/ai-access/access/MyAccessScreen'))
                .MyAccessScreen,
            }),
          },
          {
            path: 'people',
            hydrateFallbackElement: <></>,
            lazy: async () => ({
              Component: (await import('../features/ai-access/access/PeopleList')).PeopleList,
            }),
          },
          {
            path: 'guests',
            hydrateFallbackElement: <></>,
            lazy: async () => ({
              Component: (await import('../features/ai-access/access/GuestList')).GuestList,
            }),
          },
          {
            path: 'usage',
            hydrateFallbackElement: <></>,
            lazy: async () => ({
              Component: (await import('../features/ai-access/usage/UsageScreen')).UsageScreen,
            }),
          },
          {
            path: 'log',
            hydrateFallbackElement: <></>,
            lazy: async () => ({
              Component: (await import('../features/ai-access/access/SecurityLog')).SecurityLog,
            }),
          },
        ],
      },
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
