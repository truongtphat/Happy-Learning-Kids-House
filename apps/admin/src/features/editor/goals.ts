import type { components } from '@dreamylearn/api-client';
import { taughtLanguage } from '@dreamylearn/language';
import type { CurriculumTag } from '@dreamylearn/lesson-schema';

import type { LessonDraft } from './draft-ops';

export type Goal = components['schemas']['GoalResponse'];

const SUBJECT_OF_LANGUAGE: Record<string, string> = { en: 'english', vi: 'vietnamese' };

/** Only what this lesson can teach; everything for an island that has no goals yet. */
export function goalsFor({ island, contentLanguage }: LessonDraft, goals: Goal[]): Goal[] {
  const language = taughtLanguage(island ?? '', contentLanguage);
  const subject = language ? SUBJECT_OF_LANGUAGE[language] : island;
  const fitting = goals.filter((goal) => goal.subject === subject);
  return fitting.length > 0 ? fitting : goals;
}

export const isGoal = (tag: CurriculumTag, goal: Goal) =>
  tag.framework === goal.framework && tag.code === goal.code;

export const toTag = ({ framework, subject, level, code }: Goal): CurriculumTag => ({
  framework: framework as CurriculumTag['framework'],
  subject,
  level,
  code,
});
