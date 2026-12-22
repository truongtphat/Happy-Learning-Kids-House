import type { components } from '@dreamylearn/api-client';

import { getApiClient } from '../../../shared/api/api-client';
import { toLocalDate } from '../../../shared/date/local-date';
import { callApi } from '../call-api';
import { withSession } from '../session';

export type ChildSummary = components['schemas']['SummaryResponse'];

export function getChildSummary(childId: string) {
  const client = getApiClient();
  return callApi(() =>
    withSession(() =>
      client.GET('/children/{id}/summary', {
        params: { path: { id: childId }, query: { today: toLocalDate(new Date()) } },
      }),
    ),
  );
}
