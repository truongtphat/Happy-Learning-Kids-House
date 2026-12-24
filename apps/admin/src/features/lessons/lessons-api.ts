import type { components } from '@dreamylearn/api-client';
import type { LocalizedText } from '@dreamylearn/language';

import { getApiClient } from '../../shared/api/api-client';
import { describeApiError } from '../../shared/api/error-codes';
import { readProblemCodes } from '../../shared/api/problem';
import { withSession } from '../session/session';
import type { LessonStatus } from './lesson-actions';

export type LessonListItem = components['schemas']['LessonListItemResponse'];
export type LessonList = components['schemas']['LessonListResponse'];
export type StaffLevel = components['schemas']['StaffLevelResponse'];
export type LessonDetail = components['schemas']['LessonDetailResponse'];
export type LessonVersionSummary = components['schemas']['LessonVersionSummaryResponse'];
export type LessonVersion = components['schemas']['LessonVersionResponse'];
export type LessonTransitionTarget = 'draft' | 'in_review' | 'published' | 'archived';

export type ApiResult<T> = { ok: true; data: T } | { ok: false; errorKey: string };

type ApiCall<T> = { data?: T; error?: unknown; response: Response };

// Error codes the lesson endpoints return; anything else falls back to the shared mapping.
const LESSON_ERROR_KEYS: Record<string, string> = {
  invalid_transition: 'lessons.errors.invalidTransition',
  reviewer_is_author: 'lessons.errors.reviewerIsAuthor',
  not_draft: 'lessons.errors.notDraft',
  note_required: 'lessons.errors.noteRequired',
  invalid_content: 'lessons.errors.invalidContent',
  not_found: 'lessons.errors.notFound',
  not_version_author: 'lessons.errors.notVersionAuthor',
  version_conflict: 'lessons.errors.versionConflict',
  lesson_place_mismatch: 'lessons.errors.placeMismatch',
  invalid_title: 'lessons.errors.invalidTitle',
};

function errorKeyFor(status: number, error: unknown): string {
  const codes = readProblemCodes(error) ?? [];
  const lessonKey = codes.map((code) => LESSON_ERROR_KEYS[code]).find(Boolean);
  return lessonKey ?? describeApiError(status, codes);
}

async function settle<T>(call: () => Promise<ApiCall<T>>): Promise<ApiResult<T>> {
  const { data, error, response } = await withSession(call);
  if (data !== undefined) return { ok: true, data };
  return { ok: false, errorKey: errorKeyFor(response.status, error) };
}

export function listLessons(): Promise<ApiResult<LessonList>> {
  return settle(() => getApiClient().GET('/staff/lessons'));
}

export function listLevels(): Promise<ApiResult<StaffLevel[]>> {
  return settle(() => getApiClient().GET('/staff/levels'));
}

export function createLesson(
  levelId: string,
  title: LocalizedText,
): Promise<ApiResult<LessonDetail>> {
  return settle(() =>
    getApiClient().POST('/staff/lessons', {
      body: { levelId, title: { en: title.en, vi: title.vi ?? null } },
    }),
  );
}

export function getLesson(lessonId: string): Promise<ApiResult<LessonDetail>> {
  return settle(() =>
    getApiClient().GET('/staff/lessons/{lessonId}', { params: { path: { lessonId } } }),
  );
}

export function getVersion(lessonId: string, version: number): Promise<ApiResult<LessonVersion>> {
  return settle(() =>
    getApiClient().GET('/staff/lessons/{lessonId}/versions/{version}', {
      params: { path: { lessonId, version } },
    }),
  );
}

export function createDraft(lessonId: string): Promise<ApiResult<LessonVersion>> {
  return settle(() =>
    getApiClient().POST('/staff/lessons/{lessonId}/versions', { params: { path: { lessonId } } }),
  );
}

export function saveContent(
  lessonId: string,
  version: number,
  content: unknown,
): Promise<ApiResult<LessonVersion>> {
  return settle(() =>
    getApiClient().PUT('/staff/lessons/{lessonId}/versions/{version}', {
      params: { path: { lessonId, version } },
      body: { content: content as Record<string, never> },
    }),
  );
}

export function transitionVersion(
  lessonId: string,
  version: number,
  to: LessonTransitionTarget,
  note?: string,
): Promise<ApiResult<components['schemas']['LessonVersionSummaryResponse']>> {
  return settle(() =>
    getApiClient().POST('/staff/lessons/{lessonId}/versions/{version}/transition', {
      params: { path: { lessonId, version } },
      body: { to, note: note ?? null },
    }),
  );
}

export function getCurrentStaffId(): Promise<ApiResult<string>> {
  return settle(async () => {
    const result = await getApiClient().GET('/staff/me');
    return { data: result.data?.id, error: result.error, response: result.response };
  });
}

export function isStatus(value: string): value is LessonStatus {
  return (
    value === 'draft' || value === 'in_review' || value === 'published' || value === 'archived'
  );
}
