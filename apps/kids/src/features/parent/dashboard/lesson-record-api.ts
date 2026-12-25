import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../../shared/api/api-client';
import { callApi } from '../call-api';
import { withSession } from '../session';

export type LessonRecordRow = components['schemas']['LessonRecordDto'];

/** Last played first. */
export function getLessonRecord(childId: string) {
  return callApi(() =>
    withSession(() =>
      getApiClient().GET('/children/{id}/lesson-record', { params: { path: { id: childId } } }),
    ),
  );
}
