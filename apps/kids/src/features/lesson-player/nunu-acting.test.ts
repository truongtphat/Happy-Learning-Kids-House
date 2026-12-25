import type { ActivityType } from '@dreamylearn/lesson-schema';
import { describe, expect, it } from 'vitest';

import { drawnPose, isDrawn, type NunuPose } from '../../shared/ui/nunu';
import { type NunuMoment, poseFor, posesAhead } from './nunu-acting';

const everyPicture = () => true;
const missing =
  (...poses: NunuPose[]) =>
  (pose: NunuPose) =>
    !poses.includes(pose);

function moment(change: Partial<NunuMoment> = {}): NunuMoment {
  return {
    activityType: 'tap-choice',
    result: 'none',
    hintShown: false,
    rightCount: 0,
    wrongCount: 0,
    ...change,
  };
}

describe('poseFor', () => {
  it.each([
    ['listen-and-pick', 'listen'],
    ['tap-choice', 'look'],
    ['count-objects', 'count'],
    ['drag-match', 'carry'],
    ['sequence', 'arrange'],
    ['something-new', 'think'],
  ])('thinks about %s with "%s"', (activityType, pose) => {
    const thinking = moment({ activityType: activityType as ActivityType });
    expect(poseFor(thinking, everyPicture)).toBe(pose);
    expect(poseFor(thinking, () => false)).toBe('think');
  });

  it('prefers the pose chosen for the activity, if it has a picture', () => {
    const thinking = moment({ activityType: 'count-objects', thinkingPose: 'point' });
    expect(poseFor(thinking, everyPicture)).toBe('point');
    expect(poseFor(thinking, missing('point'))).toBe('count');
    expect(poseFor({ ...thinking, result: 'correct' }, everyPicture)).toBe('clap');
    expect(posesAhead({ type: 'count-objects', thinkingPose: 'point' }, 0)).toContain('point');
  });

  it('shows four different poses for four right answers', () => {
    const poses = [0, 1, 2, 3, 4].map((rightCount) =>
      poseFor(moment({ result: 'correct', rightCount }), everyPicture),
    );
    expect(poses).toEqual(['clap', 'jump', 'dance', 'proud', 'clap']);
  });

  it('skips missing pictures and still never repeats a pose in a row', () => {
    const poses = [0, 1, 2, 3].map((rightCount) =>
      poseFor(moment({ result: 'correct', rightCount }), missing('jump', 'proud')),
    );
    expect(poses).toEqual(['clap', 'dance', 'clap', 'dance']);
  });

  it('takes turns for wrong answers and has an idea with the hint', () => {
    const wrong = (wrongCount: number, hintShown = false) =>
      moment({ result: 'retry', wrongCount, hintShown });
    expect(poseFor(wrong(1), everyPicture)).toBe('thumb');
    expect(poseFor(wrong(2), everyPicture)).toBe('heart');
    expect(poseFor(wrong(2, true), everyPicture)).toBe('idea');
    expect(poseFor(wrong(2, true), missing('idea', 'heart'))).toBe('thumb');
  });

  it('only asks for pictures that exist', () => {
    for (const result of ['none', 'correct', 'retry'] as const) {
      expect(isDrawn(poseFor(moment({ result, wrongCount: 1 })))).toBe(true);
    }
  });
});

describe('posesAhead', () => {
  it('lists each pose this activity can show once', () => {
    const poses = posesAhead({ type: 'count-objects' }, 1);
    expect(new Set(poses).size).toBe(poses.length);
    expect(poses).toContain(poseFor(moment({ activityType: 'count-objects' })));
    expect(poses).toContain(poseFor(moment({ result: 'correct', rightCount: 1 })));
  });
});

describe('drawnPose', () => {
  it('gives every planned pose a picture', () => {
    expect((['listen', 'jump', 'heart', 'wave'] as const).map(drawnPose).every(isDrawn)).toBe(true);
  });
});
