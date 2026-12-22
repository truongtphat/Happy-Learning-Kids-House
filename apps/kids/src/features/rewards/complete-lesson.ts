import { getAllLessonProgress, type LessonCompletion, recordCompletion } from '../progress';
import { getActiveChildId } from '../progress/active-child';
import { earnedRewards, rewardsFor } from './reward-rules';
import { getEarnedRewards } from './reward-store';
import type { RewardSlug } from './rewards';

/** Saves a finished lesson and returns the stickers this lesson has just earned. */
export async function completeLesson(completion: LessonCompletion): Promise<RewardSlug[]> {
  // Saving the lesson matters most: without the stickers from before, it is only not announced.
  const before = await readBefore().catch(() => undefined);
  const saved = await recordCompletion(completion);
  if (!before) return [];

  const others = before.progress.filter(({ lessonId }) => lessonId !== completion.lessonId);
  const already = earnedRewards(before.progress, before.fromServer);
  return rewardsFor([...others, saved]).filter((slug) => !already.includes(slug));
}

async function readBefore() {
  const [progress, fromServer] = await Promise.all([
    getAllLessonProgress(),
    getActiveChildId().then(getEarnedRewards),
  ]);
  return { progress, fromServer };
}
