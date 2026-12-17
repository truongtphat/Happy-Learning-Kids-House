---
category: delivery
title: "M2-01 Lesson schema: all 5 activity types"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M2-01
milestone: M2
feature: M2-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [packages/lesson-schema/src/, packages/lesson-schema/package.json, content/seed/]
---

# M2-01 Lesson schema: all 5 activity types

## Goal
`@dreamylearn/lesson-schema` describes all five MVP activity templates (`listen-and-pick`, `tap-choice`, `drag-match`, `count-objects`, `sequence`) with a shared *item* shape, an optional `hint` on every activity, and a required `targetCaption` on `listen-and-pick`. It also exports valid sample activities for tests in other packages. Field rules: [lesson pack format, "Template fields"](../../../03-content/lesson-pack-format.md#template-fields-schema-v1).

## Files
| File | Purpose |
|---|---|
| `src/item.ts` (new) | Item shape shared by choices, drag pairs, sequence items, counted objects |
| `src/activities/base.ts` (new) | Fields every activity has |
| `src/activities/choice.ts` | Choice = item + `id` + `correct` |
| `src/activities/listen-and-pick.ts`, `tap-choice.ts` | Rewritten on the base shape |
| `src/activities/drag-match.ts`, `count-objects.ts`, `sequence.ts` (new) | The three new templates |
| `src/lesson-pack.ts` | Union of 5 types; per-type checks |
| `src/index.ts` | Export schemas and types |
| `src/testing/build-lesson-pack.ts` | Fixture + `SAMPLE_ACTIVITIES` |
| `src/lesson-pack.test.ts` | Existing tests (one narrowed) + new tests |
| `package.json` | Add the `./testing` export |
| `content/seed/lang-alpha-01/` | **Delete** (old draft that references audio/images that don't exist; M2-15 writes the new seed lessons) |

All paths below are under `packages/lesson-schema/` unless they start with `content/`.

## Steps
1. **`src/item.ts`**
```ts
import { z } from 'zod';

import { localizedTextSchema } from './localized-text';

// Target content (a letter, a number, an English word) is plain text; other labels are { en, vi }.
export const itemLabelSchema = z.union([z.string().min(1), localizedTextSchema]);

export const itemSchema = z.object({
  label: itemLabelSchema,
  hideLabel: z.boolean().optional(),
  image: z.string().min(1).optional(),
  symbol: z.string().min(1).max(8).optional(),
});

export type ItemLabel = z.infer<typeof itemLabelSchema>;
export type Item = z.infer<typeof itemSchema>;
```
2. **`src/activities/base.ts`**
```ts
import { z } from 'zod';

import { audioSlotSchema } from '../audio';
import { localizedTextSchema } from '../localized-text';

export const feedbackSchema = z.object({ correct: localizedTextSchema, retry: localizedTextSchema });

export const activityBaseShape = {
  id: z.string().min(1),
  prompt: localizedTextSchema,
  promptAudio: audioSlotSchema.optional(),
  hint: localizedTextSchema.optional(),
  feedback: feedbackSchema,
};
```
3. **`src/activities/choice.ts`**: `export const choiceSchema = itemSchema.extend({ id: z.string().min(1), correct: z.boolean().optional() });` and `export type Choice = z.infer<typeof choiceSchema>;`
4. **`listen-and-pick.ts`**: `z.object({ ...activityBaseShape, type: z.literal('listen-and-pick'), targetAudio: audioSlotSchema, targetCaption: localizedTextSchema, choices: z.array(choiceSchema).min(2).max(4) })`; export `ListenAndPickActivity`.
   **`tap-choice.ts`**: `z.object({ ...activityBaseShape, type: z.literal('tap-choice'), choices: z.array(choiceSchema).min(2).max(4) })`; export `TapChoiceActivity`.
5. **`drag-match.ts`**: `export const dragPairSchema = z.object({ id: z.string().min(1), item: itemSchema, target: itemSchema });` and `dragMatchSchema = z.object({ ...activityBaseShape, type: z.literal('drag-match'), pairs: z.array(dragPairSchema).min(2).max(4) })`; export `DragPair`, `DragMatchActivity`.
   **`count-objects.ts`**: `z.object({ ...activityBaseShape, type: z.literal('count-objects'), object: itemSchema, count: z.number().int().min(1).max(10), choices: z.array(z.number().int().min(0).max(20)).min(2).max(4) })`; export `CountObjectsActivity`.
   **`sequence.ts`**: `export const sequenceItemSchema = itemSchema.extend({ id: z.string().min(1) });` and `z.object({ ...activityBaseShape, type: z.literal('sequence'), items: z.array(sequenceItemSchema).min(3).max(5) })` (`items` are in the **correct** order); export `SequenceItem`, `SequenceActivity`.
6. **`src/lesson-pack.ts`**
   - `activitySchema = z.discriminatedUnion('type', [listenAndPickSchema, tapChoiceSchema, dragMatchSchema, countObjectsSchema, sequenceSchema])`; `export type Activity = z.infer<typeof activitySchema>;` `export type ActivityType = Activity['type'];`
   - Extract the island enum to `export const islandIdSchema = z.enum(['language', 'math', 'science', 'logic', 'stories']);` (+ `export type IslandId`) and use it for `island`.
   - In `superRefine`, keep the duplicate-activity-id check, then call `checkActivity(activity, activityIndex, ctx)`:
```ts
function checkActivity(activity: Activity, activityIndex: number, ctx: z.RefinementCtx): void {
  switch (activity.type) {
    case 'listen-and-pick':
    case 'tap-choice':
      checkSingleCorrectChoice(activity.choices, activityIndex, ctx);
      checkUniqueIds(activity.choices, ['activities', activityIndex, 'choices'], 'duplicate choice id', ctx);
      return;
    case 'drag-match':
      checkUniqueIds(activity.pairs, ['activities', activityIndex, 'pairs'], 'duplicate pair id', ctx);
      return;
    case 'sequence':
      checkUniqueIds(activity.items, ['activities', activityIndex, 'items'], 'duplicate item id', ctx);
      return;
    case 'count-objects':
      checkCountChoices(activity, activityIndex, ctx);
      return;
  }
}
```
   - `checkUniqueIds(list: { id: string }[], basePath: (string | number)[], message: string, ctx)` adds an issue at `[...basePath, index, 'id']` for each repeated id (replaces `checkUniqueChoiceIds`).
   - `checkCountChoices`: if the choices contain a number twice → issue `duplicate number choice` at `['activities', i, 'choices']`; if they don't include `activity.count` → issue `choices must include the count` at the same path.
7. **`src/index.ts`**: export every schema above (`itemSchema`, `itemLabelSchema`, `choiceSchema`, `dragPairSchema`, `sequenceItemSchema`, the five activity schemas, `activitySchema`, `islandIdSchema`, `lessonPackSchema`, existing exports) and the types `Item`, `ItemLabel`, `Choice`, `DragPair`, `SequenceItem`, `ListenAndPickActivity`, `TapChoiceActivity`, `DragMatchActivity`, `CountObjectsActivity`, `SequenceActivity`, `Activity`, `ActivityType`, `IslandId`, `LessonPack`, `LocalizedText`, `AudioSlot`, `CurriculumTag`, `ValidationResult`. Run `pnpm exec eslint --fix packages/lesson-schema/src/index.ts` to sort.
8. **`src/testing/build-lesson-pack.ts`**: add `targetCaption: { en: 'cat', vi: 'con mèo' }` to the fixture's listen-and-pick activity, and export:
```ts
export const SAMPLE_ACTIVITIES = {
  'listen-and-pick': /* the fixture's listen-and-pick activity, id 'a1' */,
  'tap-choice': { id: 't1', type: 'tap-choice', prompt: { en: 'Which one is B?', vi: 'Đâu là chữ B?' },
    choices: [{ id: 'c1', label: 'A' }, { id: 'c2', label: 'B', correct: true }, { id: 'c3', label: 'C' }],
    feedback: FEEDBACK },
  'drag-match': { id: 'd1', type: 'drag-match', prompt: { en: 'Match the word to the picture', vi: 'Nối từ với hình' },
    pairs: [
      { id: 'p1', item: { label: 'cat' }, target: { label: { en: 'cat', vi: 'con mèo' }, symbol: '🐱', hideLabel: true } },
      { id: 'p2', item: { label: 'dog' }, target: { label: { en: 'dog', vi: 'con chó' }, symbol: '🐶', hideLabel: true } },
    ], feedback: FEEDBACK },
  'count-objects': { id: 'n1', type: 'count-objects', prompt: { en: 'How many apples?', vi: 'Có mấy quả táo?' },
    object: { label: { en: 'apple', vi: 'quả táo' }, symbol: '🍎' }, count: 3, choices: [2, 3, 4], feedback: FEEDBACK },
  'sequence': { id: 's1', type: 'sequence', prompt: { en: 'Put the numbers in order', vi: 'Xếp các số theo thứ tự' },
    items: [{ id: 'i1', label: '1' }, { id: 'i2', label: '2' }, { id: 'i3', label: '3' }], feedback: FEEDBACK },
} satisfies { [K in ActivityType]: Extract<Activity, { type: K }> };
```
   with `const FEEDBACK = { correct: { en: 'Great job!', vi: 'Giỏi lắm!' }, retry: { en: 'Try again', vi: 'Thử lại nhé' } };` and `buildLessonPack` using `SAMPLE_ACTIVITIES['listen-and-pick']` as its one activity.
9. **`package.json`** `exports`: add `"./testing": "./src/testing/build-lesson-pack.ts"`.
10. Delete `content/seed/lang-alpha-01/` (`git rm -r`). Leave `content/seed/` itself (add an empty `content/seed/.gitkeep`).

## Tests to write (don't run; gate M2-TA runs them)
In `src/lesson-pack.test.ts`. First fix the existing `rejects duplicate choice ids` test so it narrows like the others: `if (activity?.type !== 'listen-and-pick') throw new Error('fixture changed');`.
| Test name | Asserts |
|---|---|
| `accepts every activity type` | `buildLessonPack({ activities: Object.values(SAMPLE_ACTIVITIES) })` is `ok` |
| `requires a caption on listen-and-pick` | removing `targetCaption` → not ok, an error contains `targetCaption` |
| `accepts a hint` | sample tap-choice with `hint: { en: 'Look at the shape' }` → ok |
| `accepts plain and translated item labels` | a choice with `label: { en: 'cat', vi: 'con mèo' }` → ok |
| `rejects duplicate drag pair ids` | two pairs with id `p1` → error contains `duplicate pair id` |
| `rejects count choices without the count` | `count: 3, choices: [1, 2]` → error contains `choices must include the count` |
| `rejects duplicate number choices` | `choices: [3, 3, 4]` → error contains `duplicate number choice` |
| `rejects a sequence of two items` | `items` with 2 entries → not ok |
| `rejects duplicate sequence item ids` | two items with id `i1` → error contains `duplicate item id` |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/lesson-schema typecheck` → exit 0
- `pnpm --filter @dreamylearn/lesson-schema build` → prints `OK: wrote dist/lesson-pack.schema.json`
- `pnpm --filter @dreamylearn/content validate` → prints `OK: 0 lessons valid`
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Pack manifest, catalog and voice schemas (M2-22); the new seed lessons (M2-15); any player code.

## Report (filled in by the sub-agent)
- **Summary:** Added the shared item, base and per-activity schemas; the lesson pack union now covers all five MVP activity types with per-type checks; exported the testing fixtures (`SAMPLE_ACTIVITIES`) via a `./testing` export; removed the old `lang-alpha-01` draft seed.
- **Files changed:** packages/lesson-schema/src/{item.ts, activities/base.ts, activities/choice.ts, activities/listen-and-pick.ts, activities/tap-choice.ts, activities/drag-match.ts, activities/count-objects.ts, activities/sequence.ts, lesson-pack.ts, index.ts, lesson-pack.test.ts, testing/build-lesson-pack.ts}, packages/lesson-schema/package.json, content/seed/lang-alpha-01/lesson.json (deleted), content/seed/.gitkeep (added).
- **Static checks + results:** `pnpm --filter @dreamylearn/lesson-schema typecheck` PASS; `... build` PASS (OK: wrote dist/lesson-pack.schema.json); `pnpm --filter @dreamylearn/content validate` PASS (OK: 0 lessons valid); `pnpm lint` PASS (after eslint --fix on owned files); `pnpm format:check` PASS (after prettier --write on owned files).
- **Deviations from the card:** none in behavior. Tests were written but not run (per the card). eslint/prettier fixers were limited to owned paths.
- **Notes for the next agent:** `pnpm install` was needed in this worktree. `dist/` is git-ignored. The `README`-style docs were not touched.
