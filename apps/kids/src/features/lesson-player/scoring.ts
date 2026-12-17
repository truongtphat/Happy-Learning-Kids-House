export type ActivityOutcome = { activityId: string; attempts: number; skipped?: boolean };
export type LessonRewards = { stars: number; xp: number };
export type LessonScore = { stars: number; xp: number; firstTryCount: number };

const THREE_STAR_RATIO = 0.8;
const TWO_STAR_RATIO = 0.5;

/** Finishing always earns at least one star; retries never take stars away beyond the ratio. */
export function scoreLesson(outcomes: ActivityOutcome[], rewards: LessonRewards): LessonScore {
  const scored = outcomes.filter((outcome) => !outcome.skipped);
  if (scored.length === 0) return { stars: rewards.stars, xp: rewards.xp, firstTryCount: 0 };
  const firstTryCount = scored.filter((outcome) => outcome.attempts === 1).length;
  const ratio = firstTryCount / scored.length;
  const earned = ratio >= THREE_STAR_RATIO ? 3 : ratio >= TWO_STAR_RATIO ? 2 : 1;
  return { stars: Math.min(earned, rewards.stars), xp: rewards.xp, firstTryCount };
}
