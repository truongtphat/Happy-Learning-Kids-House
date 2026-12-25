import type { Activity, ActivityType, ThinkingPose } from '@dreamylearn/lesson-schema';

import { isDrawn, type NunuPose } from '../../shared/ui/nunu';
import { getTemplate } from '../activities/registry';
import type { CheckResult } from './template';

const RIGHT: readonly NunuPose[] = ['clap', 'jump', 'dance', 'proud'];
const WRONG: readonly NunuPose[] = ['thumb', 'heart'];

export type NunuMoment = {
  activityType: ActivityType;
  /** Chosen in the Studio for this activity. */
  thinkingPose?: ThinkingPose;
  result: CheckResult;
  hintShown: boolean;
  /** Right answers before this one, plus the place of the lesson in its level. */
  rightCount: number;
  /** Wrong tries on this activity, with the current one. */
  wrongCount: number;
};

type HasPicture = (pose: NunuPose) => boolean;

/** In a fixed order, so nothing repeats twice in a row and pictures of it can be compared. */
function takeTurns(poses: readonly NunuPose[], turn: number, hasPicture: HasPicture): NunuPose {
  const drawn = poses.filter(hasPicture);
  return drawn[turn % drawn.length] ?? poses[0]!;
}

export function poseFor(moment: NunuMoment, hasPicture: HasPicture = isDrawn): NunuPose {
  const { activityType, thinkingPose, result, hintShown, rightCount, wrongCount } = moment;
  if (result === 'correct') return takeTurns(RIGHT, rightCount, hasPicture);
  if (result === 'retry') {
    if (hintShown && hasPicture('idea')) return 'idea';
    return takeTurns(WRONG, Math.max(0, wrongCount - 1), hasPicture);
  }
  const wanted = [thinkingPose, getTemplate(activityType)?.pose];
  return wanted.find((pose) => pose && hasPicture(pose)) ?? 'think';
}

/** Every pose this activity can show, to be fetched before it is needed. */
export function posesAhead(
  { type, thinkingPose }: Pick<Activity, 'type' | 'thinkingPose'>,
  rightCount: number,
): NunuPose[] {
  const base = { activityType: type, thinkingPose, hintShown: false, rightCount, wrongCount: 1 };
  const poses = [
    poseFor({ ...base, result: 'none' }),
    poseFor({ ...base, result: 'correct' }),
    poseFor({ ...base, result: 'retry' }),
    poseFor({ ...base, result: 'retry', wrongCount: 2 }),
    poseFor({ ...base, result: 'retry', wrongCount: 2, hintShown: true }),
  ];
  return [...new Set(poses)];
}
