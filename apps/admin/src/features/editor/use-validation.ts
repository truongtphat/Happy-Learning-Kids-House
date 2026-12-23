import { useEffect, useMemo, useState } from 'react';

import type { LessonDraft } from './draft-ops';
import { collectChecks, type LessonCheck } from './lesson-checks';

export const VALIDATION_DELAY_MS = 200;

// Validation runs after the author pauses typing, so the list does not flicker on every key.
export function useValidationIssues(
  draft: LessonDraft,
  delayMs: number = VALIDATION_DELAY_MS,
): LessonCheck[] {
  const [settledDraft, setSettledDraft] = useState(draft);

  useEffect(() => {
    const timer = setTimeout(() => setSettledDraft(draft), delayMs);
    return () => clearTimeout(timer);
  }, [draft, delayMs]);

  return useMemo(() => collectChecks(settledDraft), [settledDraft]);
}
