import { useCallback } from 'react';

import { useLoadable } from '../../shared/api/use-loadable';
import {
  type ApiResult,
  getCurrentStaffId,
  getLesson,
  getVersion,
  type LessonListItem,
  listLessons,
  listLevels,
} from './lessons-api';

export type LessonsForStaff = { lessons: LessonListItem[]; hasMore: boolean; staffId: string };

async function loadLessonsAndStaffId(): Promise<ApiResult<LessonsForStaff>> {
  const [lessons, staffId] = await Promise.all([listLessons(), getCurrentStaffId()]);
  if (!lessons.ok) return lessons;
  if (!staffId.ok) return staffId;
  return { ok: true, data: { ...lessons.data, staffId: staffId.data } };
}

export function useLessonsForStaff() {
  return useLoadable(loadLessonsAndStaffId);
}

export function useLevels() {
  return useLoadable(listLevels);
}

export function useLesson(lessonId: string) {
  return useLoadable(useCallback(() => getLesson(lessonId), [lessonId]));
}

export function useVersion(lessonId: string, version: number) {
  return useLoadable(useCallback(() => getVersion(lessonId, version), [lessonId, version]));
}

export function useCurrentStaffId() {
  return useLoadable(getCurrentStaffId);
}
