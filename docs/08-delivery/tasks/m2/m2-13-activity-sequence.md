---
category: delivery
title: "M2-13 Activity: sequence"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
id: M2-13
milestone: M2
feature: M2-FC
type: build
wave: 3
depends_on: [M2-08, M2-28]
model: haiku
owns: [apps/kids/src/features/activities/sequence/]
---

# M2-13 Activity: sequence

## Goal
The `sequence` template: put 3–5 items in order (letters, numbers, later story steps). The items start shuffled (`seededShuffle(activity.items, activity.id)`) in a pool; tapping one puts it in the next empty slot; tapping a placed item takes it back. Works the same with touch, mouse and keyboard (all buttons). Same contract as `tap-choice` (M2-10: read its code shape, don't import from its folder).

Answer type: `string[]`, the placed item ids in slot order. It's right when it equals the items' ids in their listed order.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/activities/sequence/SequenceView.tsx` | Slots + pool |
| `apps/kids/src/features/activities/sequence/sequence-template.ts` | The template object |
| `apps/kids/src/features/activities/sequence/sequence.test.tsx` | Tests |
| `apps/kids/src/features/activities/sequence/index.ts` | Export `sequenceTemplate` |

## Steps
1. **`SequenceView.tsx`**: props `ActivityViewProps<SequenceActivity, string[]>`. `const locked = result === 'correct';` `const pool = useMemo(() => seededShuffle(activity.items, activity.id), [activity]);` `const byId = new Map(activity.items.map((item) => [item.id, item]));` Names via `itemName(item, contentLanguage)`.
   - Help: `<p className="text-center text-xl text-ink-soft">{t('activities.sequenceHelp')}</p>`.
   - **Slots**: `<ol className="flex flex-wrap justify-center gap-3">` with one `<li>` per position `0 … items.length - 1`:
     - filled (`answer[index]`): `<button type="button" disabled={locked} aria-label={t('activities.takeBack', { item: name })} onClick={() => onAnswerChange(answer.filter((id) => id !== placedId))}>` showing the item's `ItemPicture` and name, classes `flex min-h-24 min-w-24 flex-col items-center justify-center gap-1 rounded-[var(--radius-card)] border-4 border-primary bg-card p-3 font-heading text-3xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary`;
     - empty: `<div className="flex min-h-24 min-w-24 items-center justify-center rounded-[var(--radius-card)] border-4 border-dashed border-border bg-surface-muted font-heading text-xl text-ink-soft">` showing `index + 1` (`aria-hidden`) and `<span className="sr-only">{t('activities.slot', { number: index + 1 })}: {t('activities.emptySlot')}</span>`.
   - **Pool**: `<div className="flex flex-wrap justify-center gap-4">` with a button for each `pool` item **not** in `answer`: `disabled={locked}`, `onClick={() => onAnswerChange([...answer, item.id])}`, same tile classes as `ChoiceTile` idle (`border-4 border-border bg-card min-h-24 min-w-24 …`), showing picture + name (`sr-only` name when `hideLabel`).
   - Wrap in `<div className="flex flex-col gap-6">`.
2. **`sequence-template.ts`**: `registerTemplate<SequenceActivity, string[]>({ type: 'sequence', emptyAnswer: () => [], isComplete: (activity, answer) => answer.length === activity.items.length, isCorrect: (activity, answer) => answer.length === activity.items.length && activity.items.every((item, index) => answer[index] === item.id), View: SequenceView })`.

## Tests to write (don't run; gate M2-TC runs them)
Import `'../../../shared/i18n/i18n'` first. Base: `SAMPLE_ACTIVITIES['sequence']` (items `1`, `2`, `3`, ids `i1`–`i3`). Render the view directly as in M2-10's helper, `answer={[]}`.
| Test name | Asserts |
|---|---|
| `starts shuffled with empty slots` | 3 pool buttons, not in the order `1, 2, 3`; 3 texts matching `/Place \d: Empty/` |
| `tapping an item fills the next slot` | click `2` → `onAnswerChange(['i2'])` |
| `placed items leave the pool` | `answer={['i2']}` → only buttons `1` and `3` in the pool, and a `Take back 2` button |
| `taking an item back` | `answer={['i2', 'i1']}`, click `Take back 2` → `onAnswerChange(['i1'])` |
| `complete and correct` | `isComplete(a, ['i1','i2'])` false; `isCorrect(a, ['i1','i2','i3'])` true; `['i2','i1','i3']` false |
| `locked after a correct answer` | `result="correct"`, `answer={['i1','i2','i3']}` → every button disabled |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Dragging to reorder (taps are enough for 3–5 items), registering the template (M2-24).

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
