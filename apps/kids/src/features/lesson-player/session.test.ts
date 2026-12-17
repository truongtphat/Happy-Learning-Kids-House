import { describe, expect, it } from 'vitest';

import { createSession, showHint } from './session';

const activities = [{ id: 'a1' }, { id: 'a2' }];

function setup() {
  return createSession(activities, (index) => `empty-${index}`);
}

describe('lesson session', () => {
  it('starts on the first activity', () => {
    const { initial } = setup();
    expect(initial.activityIndex).toBe(0);
    expect(initial.answer).toBe('empty-0');
    expect(initial.result).toBe('none');
    expect(initial.finished).toBe(false);
  });

  it('an empty lesson is finished', () => {
    expect(createSession([], (index) => `empty-${index}`).initial.finished).toBe(true);
  });

  it('a wrong answer asks to try again', () => {
    const { initial, reduce } = setup();
    const state = reduce(initial, { type: 'check', correct: false });
    expect(state.result).toBe('retry');
    expect(state.attempts).toBe(1);
  });

  it('changing the answer clears try again', () => {
    const { initial, reduce } = setup();
    const retry = reduce(initial, { type: 'check', correct: false });
    const changed = reduce(retry, { type: 'answer', answer: 'new' });
    expect(changed.result).toBe('none');
    expect(changed.answer).toBe('new');
    expect(changed.attempts).toBe(1);
  });

  it('check is ignored until the answer changes', () => {
    const { initial, reduce } = setup();
    const retry = reduce(initial, { type: 'check', correct: false });
    const again = reduce(retry, { type: 'check', correct: true });
    expect(again.result).toBe('retry');
  });

  it('hint after the second wrong try', () => {
    const { initial, reduce } = setup();
    const once = reduce(reduce(initial, { type: 'answer', answer: 'x' }), {
      type: 'check',
      correct: false,
    });
    expect(showHint(once)).toBe(false);
    const twice = reduce(reduce(once, { type: 'answer', answer: 'y' }), {
      type: 'check',
      correct: false,
    });
    expect(showHint(twice)).toBe(true);
  });

  it('next only after a correct answer', () => {
    const { initial, reduce } = setup();
    const retry = reduce(initial, { type: 'check', correct: false });
    expect(reduce(retry, { type: 'next' })).toBe(retry);

    const correct = reduce(initial, { type: 'check', correct: true });
    const next = reduce(correct, { type: 'next' });
    expect(next.activityIndex).toBe(1);
    expect(next.answer).toBe('empty-1');
    expect(next.attempts).toBe(0);
  });

  it('a correct answer is locked', () => {
    const { initial, reduce } = setup();
    const correct = reduce(initial, { type: 'check', correct: true });
    const attempted = reduce(correct, { type: 'answer', answer: 'changed' });
    expect(attempted.answer).toBe('empty-0');
    expect(attempted.result).toBe('correct');
  });

  it('records attempts and finishes', () => {
    const { initial, reduce } = setup();
    let state = reduce(initial, { type: 'check', correct: false });
    state = reduce(state, { type: 'answer', answer: 'fix' });
    state = reduce(state, { type: 'check', correct: true });
    state = reduce(state, { type: 'next' });
    state = reduce(state, { type: 'check', correct: true });
    state = reduce(state, { type: 'next' });
    expect(state.finished).toBe(true);
    expect(state.outcomes).toEqual([
      { activityId: 'a1', attempts: 2 },
      { activityId: 'a2', attempts: 1 },
    ]);
  });

  it('skip moves on without scoring', () => {
    const { initial, reduce } = setup();
    const skipped = reduce(initial, { type: 'skip' });
    expect(skipped.outcomes).toEqual([{ activityId: 'a1', attempts: 0, skipped: true }]);
    expect(skipped.activityIndex).toBe(1);
  });
});
