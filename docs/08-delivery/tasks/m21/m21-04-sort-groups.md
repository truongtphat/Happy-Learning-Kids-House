---
category: delivery
title: "M21-04 Sorting into groups"
status: done
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-04
milestone: M21
feature: M21-FB
type: build
wave: 5
depends_on: [M21-03]
model: main
owns: [packages/lesson-schema/, apps/kids/src/, apps/admin/src/, content/src/, apps/kids/e2e/, api/src/DreamyLearn.Api/Features/Lessons/]
---

# M21-04 Sorting into groups

## Goal
The format works from the Studio to the child, as in the [prototype](../../../02-brand/question-types-prototype/index.html).

## Data
```ts
{ type: 'sort-groups',
  groups: { id: string; label: ItemLabel }[],          // 2 or 3
  items: (Item & { id: string; group: string })[] }    // 3 to 8; no group stays empty
// answer: Record<itemId, groupId>
```

## Rules
- Tap an item, then a group; or drag it. Tap an item in a group and then another group to move it.
- "Check" works when every item is in a group. After a wrong try only the wrong ones are marked.
- `use-drag.ts` in `activities/shared/`: the dragging of `DragMatchView`, moved there first without a change (own commit), then used by both.
- Three groups stand below each other on phones.
- Tap, drag (where shown) and keyboard. Targets ≥ 56 px, answers in one text size. After a right answer everything is locked.

## Files
Definition (M21-01), view in `apps/kids/src/features/activities/`, form in `apps/admin/src/features/editor/forms/`, texts, `solve.ts`, the generated list (M21-02).

## Tests to write
| Test | Asserts |
|---|---|
| `answer.test.ts` | right, one wrong, not complete |
| `SortGroupsView.test.tsx` | tap, drag, move, locked |
| `DragMatchView.test.tsx` | passes unchanged after moving the dragging |
| `<Form>.test.tsx` | add, change, remove; limits; every check has a plain sentence |
| `e2e/formats.spec.ts` (add) | phone upright and sideways, iPad, computer; English and Vietnamese; keyboard only; no accessibility fault |

## Checks
`pnpm test` · `pnpm --filter kids build`, `size` ≤ 138 KB · `ux-review` skill in EN and VI. `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Technical docs
[Lesson format](../../../03-content/lesson-pack-format.md): fields and rule. Texts of the format in both languages.

## Report
Done 2026-12-24. As in the prototype. A tap anywhere in a group puts the held item there, also on an item already in it. The retry mark is smaller on these low tiles, because the normal one covered the end of a word. `e2e/drag.spec.ts` drags with a real mouse and finger, on phone, iPad and computer; the helpers for example lessons moved to `e2e/example-lesson.ts`. First download 137.05 KB.

New texts, not in the plan, for the user to read (the other new Studio labels are under `editor.groups` in the text files):

| Where | English | Tiếng Việt |
|---|---|---|
| Screen reader, item in a group | {{item}}, in {{group}} | {{item}}, trong nhóm {{group}} |
| Studio, help | Use 2 or 3 groups and 3 to 8 items. No group stays empty. | Dùng 2 hoặc 3 nhóm và từ 3 đến 8 mục. Không để nhóm nào trống. |
| Studio, check | Every group needs at least one item | Mỗi nhóm cần ít nhất một mục |
| Studio, item | Item {{number}} belongs to | Mục {{number}} thuộc nhóm |

Browser tests ran in the installed Edge, not in Playwright's Chromium. The API tests that need Docker were not run; they are in the gate.
