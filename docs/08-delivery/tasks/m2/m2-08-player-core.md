---
category: delivery
title: "M2-08 Lesson player core: template contract and session state"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 07-engineering/coding-standards.md
  - 02-brand/ux-ui-guidelines.md
id: M2-08
milestone: M2
feature: M2-FC
type: build
wave: 2
depends_on: [M2-01, M2-02]
model: haiku
owns: [apps/kids/src/features/lesson-player/template.ts, apps/kids/src/features/lesson-player/session.ts, apps/kids/src/features/lesson-player/session.test.ts, apps/kids/src/features/activities/shared/seeded-shuffle.ts, apps/kids/src/features/activities/shared/seeded-shuffle.test.ts]
---

# M2-08 Lesson player core: template contract and session state

## Goal
The two pieces every activity template and the player screen share:
1. **One template contract** (coding standards: "Activity templates share one contract"), so the player renders any of the five templates the same way. Each template provides `emptyAnswer`, `isComplete`, `isCorrect` and a `View`.
2. **The lesson session** as a pure reducer: current activity, the child's answer, check result, attempts, outcomes for scoring, finished. Feedback rules from [UX guidelines §6](../../../02-brand/ux-ui-guidelines.md): a wrong answer shows "try again" (never a loss), a hint appears after the **2nd** wrong try, and "Next" appears only after a correct answer.

Also a deterministic shuffle for templates that must not show items in answer order.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/lesson-player/template.ts` | Contract types + `registerTemplate` |
| `apps/kids/src/features/lesson-player/session.ts` + `.test.ts` | `createSession`, `showHint` |
| `apps/kids/src/features/activities/shared/seeded-shuffle.ts` + `.test.ts` | `seededShuffle` |

## Steps
1. **`template.ts`**
```ts
import type { Activity, ActivityType, AudioSlot } from '@dreamylearn/lesson-schema';
import type { ComponentType } from 'react';

import type { Language } from '../../shared/i18n/i18n';

export type CheckResult = 'none' | 'correct' | 'retry';

export type ActivityViewProps<TActivity extends Activity, TAnswer> = {
  activity: TActivity;
  answer: TAnswer;
  onAnswerChange: (answer: TAnswer) => void;
  result: CheckResult;
  /** Language of the target content: always English on Language Island. */
  contentLanguage: Language;
  uiLanguage: Language;
  assetUrl: (file: string) => string;
  /** Resolves false when there is no playable audio, so the view shows text instead. */
  playAudio: (slot: AudioSlot | undefined, language: Language) => Promise<boolean>;
};

export type ActivityTemplate<TActivity extends Activity, TAnswer> = {
  type: TActivity['type'];
  emptyAnswer: (activity: TActivity) => TAnswer;
  isComplete: (activity: TActivity, answer: TAnswer) => boolean;
  isCorrect: (activity: TActivity, answer: TAnswer) => boolean;
  View: ComponentType<ActivityViewProps<TActivity, TAnswer>>;
};

/** Type-erased template, so one registry can hold all five. */
export type RegisteredTemplate = {
  type: ActivityType;
  emptyAnswer: (activity: Activity) => unknown;
  isComplete: (activity: Activity, answer: unknown) => boolean;
  isCorrect: (activity: Activity, answer: unknown) => boolean;
  View: ComponentType<ActivityViewProps<Activity, unknown>>;
};

// Safe: the player only hands a template activities of the type it is registered for.
export function registerTemplate<TActivity extends Activity, TAnswer>(
  template: ActivityTemplate<TActivity, TAnswer>,
): RegisteredTemplate {
  return template as unknown as RegisteredTemplate;
}
```
2. **`session.ts`**
```ts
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
  | { type: 'next' }
  | { type: 'skip' }; // an activity type this build can't show: move on without scoring it

export function createSession(
  activities: { id: string }[],
  emptyAnswerFor: (index: number) => unknown,
): { initial: SessionState; reduce: (state: SessionState, action: SessionAction) => SessionState } {
  const initial: SessionState = {
    activityIndex: 0,
    answer: activities.length > 0 ? emptyAnswerFor(0) : null,
    result: 'none',
    attempts: 0,
    outcomes: [],
    finished: activities.length === 0,
  };

  function advance(state: SessionState, outcome: ActivityOutcome): SessionState {
    const outcomes = [...state.outcomes, outcome];
    const nextIndex = state.activityIndex + 1;
    if (nextIndex >= activities.length) return { ...state, outcomes, result: 'none', finished: true };
    return { activityIndex: nextIndex, answer: emptyAnswerFor(nextIndex), result: 'none', attempts: 0, outcomes, finished: false };
  }

  function reduce(state: SessionState, action: SessionAction): SessionState {
    const activity = activities[state.activityIndex];
    if (state.finished || !activity) return state;
    switch (action.type) {
      case 'answer':
        // Changing the answer after "try again" clears the feedback; a correct answer is locked.
        return state.result === 'correct' ? state : { ...state, answer: action.answer, result: 'none' };
      case 'check':
        if (state.result !== 'none') return state;
        return { ...state, attempts: state.attempts + 1, result: action.correct ? 'correct' : 'retry' };
      case 'next':
        return state.result === 'correct' ? advance(state, { activityId: activity.id, attempts: state.attempts }) : state;
      case 'skip':
        return advance(state, { activityId: activity.id, attempts: 0, skipped: true });
    }
  }

  return { initial, reduce };
}

export function showHint(state: SessionState): boolean {
  return state.result === 'retry' && state.attempts >= 2;
}
```
3. **`seeded-shuffle.ts`**
```ts
/** Same seed → same order (a retry or reload looks the same); avoids the original order when it can. */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let hash = 2166136261;
  for (const character of seed) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0;
  let state = hash || 1;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 2 ** 32;
  };
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    const current = result[index] as T;
    result[index] = result[swapIndex] as T;
    result[swapIndex] = current;
  }
  if (result.length > 1 && result.every((item, index) => item === items[index])) {
    result.push(result.shift() as T);
  }
  return result;
}
```

## Tests to write (don't run; gate M2-TC runs them)
`session.test.ts`: `const activities = [{ id: 'a1' }, { id: 'a2' }]; const { initial, reduce } = createSession(activities, (index) => `empty-${index}`);`
| Test file | Test name | Asserts |
|---|---|---|
| `session.test.ts` | `starts on the first activity` | `initial` → index 0, answer `'empty-0'`, result `'none'`, not finished |
| | `an empty lesson is finished` | `createSession([], …).initial.finished` true |
| | `a wrong answer asks to try again` | answer → check(false) → result `'retry'`, attempts 1 |
| | `changing the answer clears try again` | after retry, `answer` → result `'none'`, attempts still 1 |
| | `check is ignored until the answer changes` | retry, then check(true) again without an answer action → still `'retry'` |
| | `hint after the second wrong try` | 2 × (answer, check(false)) → `showHint` true; after 1 → false |
| | `next only after a correct answer` | `next` on `'retry'` → unchanged; on `'correct'` → index 1, answer `'empty-1'`, attempts 0 |
| | `a correct answer is locked` | after correct, `answer` → answer unchanged |
| | `records attempts and finishes` | a1: wrong, answer, right, next; a2: right, next → finished, outcomes `[{ activityId: 'a1', attempts: 2 }, { activityId: 'a2', attempts: 1 }]` |
| | `skip moves on without scoring` | `skip` → outcome `{ activityId: 'a1', attempts: 0, skipped: true }`, index 1 |
| `seeded-shuffle.test.ts` | `same seed, same order` | two calls with `'d1'` are equal |
| | `keeps every item` | sorted result equals sorted input |
| | `does not keep the answer order` | for `['1','2','3']` and seeds `'s1'`…`'s20'`, no result equals `['1','2','3']` |
| | `handles one and zero items` | `[]` → `[]`; `['x']` → `['x']` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The player screen (M2-24), the five templates (M2-09…M2-13), shared views (M2-28), the template registry (M2-24).

## Report (filled in by the sub-agent)
- **Summary:** Added the activity template contract (`template.ts`), the pure lesson session reducer (`session.ts`) with `createSession` and `showHint`, and the deterministic `seededShuffle`. Tests written per the card, not run.
- **Files changed:** `apps/kids/src/features/lesson-player/template.ts`, `apps/kids/src/features/lesson-player/session.ts`, `apps/kids/src/features/lesson-player/session.test.ts`, `apps/kids/src/features/activities/shared/seeded-shuffle.ts`, `apps/kids/src/features/activities/shared/seeded-shuffle.test.ts`.
- **Static checks + results:**
  - `pnpm --filter kids typecheck`: exit 0
  - `pnpm lint`: exit 0
  - `pnpm format:check`: exit 0 (after `prettier --write` on the three owned files that failed it)
- **Deviations from the card:** Worktree was reset to `milestone/m2` as instructed. Ran `pnpm install --frozen-lockfile` (worktree had no `node_modules`). Prettier reformatted line breaks in `session.ts`, `session.test.ts` and `seeded-shuffle.test.ts`; no code or test content changed.
- **Notes for the next agent:** `session.ts` imports `ActivityOutcome` from `./scoring`, which already exists from M2-02. Tests have not been run; the M2-TC gate runs them.
