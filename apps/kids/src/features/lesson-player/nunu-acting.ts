import type { ActivityType } from '@dreamylearn/lesson-schema';

import { isDrawn, type NunuPose } from '../../shared/ui/nunu';
import type { CheckResult } from './template';

const THINKING: Partial<Record<ActivityType, NunuPose>> = {
  'listen-and-pick': 'listen',
  'tap-choice': 'look',
  'count-objects': 'count',
  'drag-match': 'carry',
  sequence: 'arrange',
};
const RIGHT: readonly NunuPose[] = ['clap', 'jump', 'dance', 'proud'];
const WRONG: readonly NunuPose[] = ['thumb', 'heart'];

export type NunuMoment = {
  activityType: ActivityType;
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
  const { activityType, result, hintShown, rightCount, wrongCount } = moment;
  if (result === 'correct') return takeTurns(RIGHT, rightCount, hasPicture);
  if (result === 'retry') {
    if (hintShown && hasPicture('idea')) return 'idea';
    return takeTurns(WRONG, Math.max(0, wrongCount - 1), hasPicture);
  }
  const thinking = THINKING[activityType];
  return thinking && hasPicture(thinking) ? thinking : 'think';
}

/** Every pose this activity can show, to be fetched before it is needed. */
export function posesAhead(activityType: ActivityType, rightCount: number): NunuPose[] {
  const base = { activityType, hintShown: false, rightCount, wrongCount: 1 };
  const poses = [
    poseFor({ ...base, result: 'none' }),
    poseFor({ ...base, result: 'correct' }),
    poseFor({ ...base, result: 'retry' }),
    poseFor({ ...base, result: 'retry', wrongCount: 2 }),
    poseFor({ ...base, result: 'retry', wrongCount: 2, hintShown: true }),
  ];
  return [...new Set(poses)];
}
