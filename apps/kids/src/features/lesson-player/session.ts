import type { ActivityOutcome } from './scoring';
import type { CheckResult } from './template';

export type SessionState = {
  activityIndex: number;
  answer: unknown;
  result: CheckResult;
  attempts: number; // checks made on the current activity
  outcomes: ActivityOutcome[];
  finished: boolean;
};

export type SessionAction =
  | { type: 'answer'; answer: unknown }
  | { type: 'check'; correct: boolean }
  | { type: 'next'; unscored?: boolean } // unscored: own words, without right or wrong
  | { type: 'skip' }; // an activity type this build can't show: move on without scoring it

export function createSession(
  activities: { id: string }[],
  emptyAnswerFor: (index: number) => unknown,
  startAt = 0,
): { initial: SessionState; reduce: (state: SessionState, action: SessionAction) => SessionState } {
  const initial: SessionState = {
    activityIndex: startAt,
    answer: startAt < activities.length ? emptyAnswerFor(startAt) : null,
    result: 'none',
    attempts: 0,
    outcomes: [],
    finished: startAt >= activities.length,
  };

  function advance(state: SessionState, outcome: ActivityOutcome): SessionState {
    const outcomes = [...state.outcomes, outcome];
    const nextIndex = state.activityIndex + 1;
    if (nextIndex >= activities.length)
      return { ...state, outcomes, result: 'none', finished: true };
    return {
      activityIndex: nextIndex,
      answer: emptyAnswerFor(nextIndex),
      result: 'none',
      attempts: 0,
      outcomes,
      finished: false,
    };
  }

  function reduce(state: SessionState, action: SessionAction): SessionState {
    const activity = activities[state.activityIndex];
    if (state.finished || !activity) return state;
    switch (action.type) {
      case 'answer':
        // Changing the answer after "try again" clears the feedback; a correct answer is locked.
        return state.result === 'correct'
          ? state
          : { ...state, answer: action.answer, result: 'none' };
      case 'check':
        if (state.result !== 'none') return state;
        return {
          ...state,
          attempts: state.attempts + 1,
          result: action.correct ? 'correct' : 'retry',
        };
      case 'next':
        return state.result === 'correct'
          ? advance(state, {
              activityId: activity.id,
              attempts: state.attempts,
              ...(action.unscored ? { skipped: true } : {}),
            })
          : state;
      case 'skip':
        return advance(state, { activityId: activity.id, attempts: 0, skipped: true });
    }
  }

  return { initial, reduce };
}

export function showHint(state: SessionState): boolean {
  return state.result === 'retry' && state.attempts >= 2;
}
