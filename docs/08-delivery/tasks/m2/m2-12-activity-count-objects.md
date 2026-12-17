---
category: delivery
title: "M2-12 Activity: count-objects"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M2-12
milestone: M2
feature: M2-FC
type: build
wave: 3
depends_on: [M2-08, M2-28]
model: haiku
owns: [apps/kids/src/features/activities/count-objects/]
---

# M2-12 Activity: count-objects

## Goal
The `count-objects` template: a calm box shows the object `count` times (e.g. 3 🍎); the child taps the right number among 2–4 number tiles. Same contract as `tap-choice` (M2-10: read its code shape; don't import from its folder). The answer is the picked number.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/activities/count-objects/CountObjectsView.tsx` | Objects + number tiles |
| `apps/kids/src/features/activities/count-objects/count-objects-template.ts` | The template object |
| `apps/kids/src/features/activities/count-objects/count-objects.test.tsx` | Tests |
| `apps/kids/src/features/activities/count-objects/index.ts` | Export `countObjectsTemplate` |

## Steps
1. **`CountObjectsView.tsx`**: props `ActivityViewProps<CountObjectsActivity, number | null>`.
   - Objects: `<ul className="flex flex-wrap justify-center gap-4 rounded-[var(--radius-card)] bg-surface-muted p-6">` with `activity.count` items (`Array.from({ length: activity.count }, (_, index) => …)`, key `index`). Each `<li className="flex min-h-16 min-w-16 items-center justify-center">` holds `<ItemPicture item={activity.object} assetUrl={assetUrl} size="lg" />` plus `<span className="sr-only">{itemName(activity.object, contentLanguage)}</span>`. If the object has neither `image` nor `symbol`, show the name visibly instead (`<span className="font-heading text-2xl">`).
   - Number tiles: build `const choices = activity.choices.map((value) => ({ id: String(value), label: String(value) }));` and render `ChoiceGrid` with `selectedId={answer === null ? null : String(answer)}`, `onSelect={(id) => onAnswerChange(Number(id))}`, and the rest as in `TapChoiceView`.
   - Wrap both in `<div className="flex flex-col gap-6">`.
2. **`count-objects-template.ts`**: `registerTemplate<CountObjectsActivity, number | null>({ type: 'count-objects', emptyAnswer: () => null, isComplete: (_a, answer) => answer !== null, isCorrect: (activity, answer) => answer === activity.count, View: CountObjectsView })`.

## Tests to write (don't run; gate M2-TC runs them)
Import `'../../../shared/i18n/i18n'` first. Base: `SAMPLE_ACTIVITIES['count-objects']` (3 × 🍎 "apple", choices `[2, 3, 4]`). Render the view directly as in M2-10's helper.
| Test name | Asserts |
|---|---|
| `shows the object count times` | `getAllByRole('listitem')` length 3; each contains `🍎` |
| `each object has a name for screen readers` | `getAllByText('apple')` length 3 (sr-only) |
| `objects without a picture show their name` | `object: { label: 'cube' }`, `count: 2` → 2 visible `cube` texts |
| `tapping a number answers with a number` | click `3` → `onAnswerChange(3)` (a number, not `'3'`) |
| `checks the answer` | `isCorrect(activity, 3)` true, `isCorrect(activity, 4)` false, `isComplete(activity, null)` false |
| `translates the object name` | `contentLanguage="vi"` → `getAllByText('quả táo')` length 3 |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Typing a number (tiles only in the MVP), registering the template (M2-24).

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
