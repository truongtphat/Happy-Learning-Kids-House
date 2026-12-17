import { validateLessonPack } from '@dreamylearn/lesson-schema';
import { useEffect, useMemo, useState } from 'react';

import type { LessonDraft } from './draft-ops';

export const VALIDATION_DELAY_MS = 200;

export interface ValidationIssue {
  path: string;
  message: string;
  activityIndex?: number;
}

// The schema reports "path: message"; a path never contains ": ", so the first separator is the split point.
export function parseIssue(line: string): ValidationIssue {
  const separator = line.indexOf(': ');
  const path = line.slice(0, separator);
  const message = line.slice(separator + 2);
  const activityMatch = /^activities\.(\d+)/.exec(path);
  return {
    path,
    message,
    activityIndex: activityMatch ? Number(activityMatch[1]) : undefined,
  };
}

export function collectIssues(draft: LessonDraft): ValidationIssue[] {
  const result = validateLessonPack(draft);
  return result.ok ? [] : result.errors.map(parseIssue);
}

// Validation runs after the author pauses typing, so the panel does not flicker on every key.
export function useValidationIssues(
  draft: LessonDraft,
  delayMs: number = VALIDATION_DELAY_MS,
): ValidationIssue[] {
  const [settledDraft, setSettledDraft] = useState(draft);

  useEffect(() => {
    const timer = setTimeout(() => setSettledDraft(draft), delayMs);
    return () => clearTimeout(timer);
  }, [draft, delayMs]);

  return useMemo(() => collectIssues(settledDraft), [settledDraft]);
}
