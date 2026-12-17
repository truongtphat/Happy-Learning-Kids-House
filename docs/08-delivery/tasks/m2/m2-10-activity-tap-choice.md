---
category: delivery
title: "M2-10 Activity: tap-choice"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M2-10
milestone: M2
feature: M2-FC
type: build
wave: 3
depends_on: [M2-08, M2-28]
model: haiku
owns: [apps/kids/src/features/activities/tap-choice/]
---

# M2-10 Activity: tap-choice

## Goal
The `tap-choice` template: a question (shown by the player) with 2–4 answer tiles. It's the reference for the other templates: a template is a `registerTemplate({...})` object implementing the contract in `features/lesson-player/template.ts` (M2-08). The player renders the prompt, the Check/Next button and the feedback; the view only renders the answer area and reports the child's answer.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/activities/tap-choice/TapChoiceView.tsx` | Answer area |
| `apps/kids/src/features/activities/tap-choice/tap-choice-template.ts` | The template object |
| `apps/kids/src/features/activities/tap-choice/tap-choice.test.tsx` | Tests |
| `apps/kids/src/features/activities/tap-choice/index.ts` | `export { tapChoiceTemplate } from './tap-choice-template';` |

## Steps
1. **`TapChoiceView.tsx`**
```tsx
import type { TapChoiceActivity } from '@dreamylearn/lesson-schema';
import { useTranslation } from 'react-i18next';

import type { ActivityViewProps } from '../../lesson-player/template';
import { ChoiceGrid } from '../shared/ChoiceGrid';

export type ChoiceAnswer = string | null;

export function TapChoiceView({
  activity, answer, onAnswerChange, result, contentLanguage, assetUrl,
}: ActivityViewProps<TapChoiceActivity, ChoiceAnswer>) {
  const { t } = useTranslation();
  return (
    <ChoiceGrid
      choices={activity.choices}
      selectedId={answer}
      result={result}
      onSelect={onAnswerChange}
      language={contentLanguage}
      assetUrl={assetUrl}
      stateLabels={{ correct: t('lesson.correct'), retry: t('lesson.tryAgain') }}
    />
  );
}
```
2. **`tap-choice-template.ts`**
```ts
import type { TapChoiceActivity } from '@dreamylearn/lesson-schema';

import { registerTemplate } from '../../lesson-player/template';
import { type ChoiceAnswer, TapChoiceView } from './TapChoiceView';

export const tapChoiceTemplate = registerTemplate<TapChoiceActivity, ChoiceAnswer>({
  type: 'tap-choice',
  emptyAnswer: () => null,
  isComplete: (_activity, answer) => answer !== null,
  isCorrect: (activity, answer) =>
    activity.choices.some((choice) => choice.id === answer && choice.correct === true),
  View: TapChoiceView,
});
```
   If `react-refresh/only-export-components` warns because `TapChoiceView.tsx` exports a type next to the component, that's fine (warnings don't fail `pnpm lint`); don't disable the rule.

## Tests to write (don't run; gate M2-TC runs them)
`tap-choice.test.tsx` imports `'../../../shared/i18n/i18n'` first. The template object is type-erased, so call its functions with `SAMPLE_ACTIVITIES['tap-choice']` (from `@dreamylearn/lesson-schema/testing`; choices `A`, `B` (correct, `c2`), `C`). Render the view directly:
```tsx
const activity = SAMPLE_ACTIVITIES['tap-choice'];
function renderView(props: Partial<ActivityViewProps<TapChoiceActivity, ChoiceAnswer>> = {}) {
  const onAnswerChange = vi.fn();
  render(
    <TapChoiceView activity={activity} answer={null} onAnswerChange={onAnswerChange} result="none"
      contentLanguage="en" uiLanguage="en" assetUrl={(file) => file} playAudio={async () => false} {...props} />,
  );
  return { onAnswerChange };
}
```
| Test name | Asserts |
|---|---|
| `starts with no answer` | `tapChoiceTemplate.emptyAnswer(activity)` → `null`; `isComplete(activity, null)` → false |
| `checks the answer` | `isCorrect(activity, 'c2')` true; `isCorrect(activity, 'c1')` false |
| `tapping a tile answers` | click button `B` → `onAnswerChange('c2')` |
| `shows the selected tile` | `answer: 'c1'` → button `A` has `aria-pressed="true"` |
| `locks the tiles after a correct answer` | `answer: 'c2', result: 'correct'` → every button disabled |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Registering the template (M2-24), the prompt and buttons (player, M2-24).

## Report (filled in by the sub-agent)
- **Summary:** Added the `tap-choice` activity template: `TapChoiceView` renders the answer tiles via the shared `ChoiceGrid`, `tapChoiceTemplate` is registered with `registerTemplate`, and `index.ts` exports it. Tests written, not run.
- **Files changed:** `apps/kids/src/features/activities/tap-choice/TapChoiceView.tsx`, `tap-choice-template.ts`, `tap-choice.test.tsx`, `index.ts`.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing `react-refresh` warning in `ItemPicture.tsx`, not in owned files); `pnpm format:check` exit 0.
- **Deviations from the card:** Ran `eslint --fix` on the new folder to sort imports in `tap-choice.test.tsx` (lint error otherwise). No other deviations.
- **Notes for the next agent:** Template is not yet registered in the player (M2-24). The view ignores `uiLanguage`/`playAudio` as the card's code does.
