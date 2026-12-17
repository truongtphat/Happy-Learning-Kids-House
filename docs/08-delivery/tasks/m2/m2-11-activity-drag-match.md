---
category: delivery
title: "M2-11 Activity: drag-match (touch, mouse and keyboard)"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
  - 02-brand/ux-ui-guidelines.md
id: M2-11
milestone: M2
feature: M2-FC
type: build
wave: 3
depends_on: [M2-08, M2-28]
model: haiku
owns: [apps/kids/src/features/activities/drag-match/]
---

# M2-11 Activity: drag-match (touch, mouse and keyboard)

## Goal
The `drag-match` template: put each item (e.g. the word "cat") on its matching target (e.g. 🐱). It works three ways: **drag** with finger or mouse; **tap** an item, then tap a target (the required tap alternative, UX §7); and **keyboard** (items and targets are buttons, so Tab + Enter does the tap flow). Targets are shuffled with `seededShuffle(…, activity.id)` so they never sit in answer order. Same contract as `tap-choice` (M2-10: read its code shape, don't import from its folder).

Answer type: `Record<string, string>`, item pair id → the pair id of the target it sits on. It's right when every pair's item sits on its own target.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/activities/drag-match/drag-match-answer.ts` + `.test.ts` | Pure placement rules |
| `apps/kids/src/features/activities/drag-match/DragMatchView.tsx` | The board |
| `apps/kids/src/features/activities/drag-match/drag-match-template.ts` | The template object |
| `apps/kids/src/features/activities/drag-match/DragMatchView.test.tsx` | View tests |
| `apps/kids/src/features/activities/drag-match/index.ts` | Export `dragMatchTemplate` |

## Steps
1. **`drag-match-answer.ts`**
```ts
export type MatchAnswer = Record<string, string>; // item pair id → target pair id

/** Puts an item on a target; an item already there goes back to the pool. */
export function placeItem(answer: MatchAnswer, itemId: string, targetId: string): MatchAnswer {
  const next: MatchAnswer = {};
  for (const [placedItem, placedTarget] of Object.entries(answer)) {
    if (placedItem !== itemId && placedTarget !== targetId) next[placedItem] = placedTarget;
  }
  next[itemId] = targetId;
  return next;
}

export function removeFromTarget(answer: MatchAnswer, targetId: string): MatchAnswer {
  return Object.fromEntries(Object.entries(answer).filter(([, placedTarget]) => placedTarget !== targetId));
}

export function itemOnTarget(answer: MatchAnswer, targetId: string): string | undefined {
  return Object.entries(answer).find(([, placedTarget]) => placedTarget === targetId)?.[0];
}

export function isMatchComplete(pairIds: string[], answer: MatchAnswer): boolean {
  return pairIds.every((id) => answer[id] !== undefined);
}

export function isMatchCorrect(pairIds: string[], answer: MatchAnswer): boolean {
  return pairIds.every((id) => answer[id] === id);
}

/** The drop target under a pointer, found by its data attribute. */
export function targetIdAtPoint(x: number, y: number): string | undefined {
  const element = document.elementFromPoint(x, y);
  return element?.closest<HTMLElement>('[data-target-id]')?.dataset.targetId;
}
```
2. **`DragMatchView.tsx`**: props `ActivityViewProps<DragMatchActivity, MatchAnswer>`. Local state: `heldId: string | null` and `drag: { itemId: string; startX: number; startY: number; dx: number; dy: number } | null`. `const locked = result === 'correct';` `const targets = useMemo(() => seededShuffle(activity.pairs, activity.id), [activity]);` Names via `itemName(pair.item | pair.target, contentLanguage)`.
   - Help line: `<p className="text-center text-xl text-ink-soft">{t('activities.dragHelp')}</p>`.
   - **Pool** (`<div className="flex flex-wrap justify-center gap-4">`): one `<button type="button">` per pair whose item is **not** placed (`answer[pair.id] === undefined`), with `aria-pressed={heldId === pair.id}`, `disabled={locked}`, `data-item-id={pair.id}`, classes `flex min-h-24 min-w-24 touch-none flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 bg-card p-4 font-heading text-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary` + `border-primary bg-primary-soft` when held, else `border-border`. While being dragged, `style={{ transform: `translate(${drag.dx}px, ${drag.dy}px)` }}` and add `relative z-10 shadow-soft`. Content: `<ItemPicture item={pair.item} …/>` and the name (`sr-only` if `pair.item.hideLabel`).
   - **Targets** (`<div className="grid grid-cols-2 gap-4 md:grid-cols-4">`): one `<button type="button">` per shuffled pair with `data-target-id={pair.id}`, `disabled={locked}`, classes `flex min-h-32 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 border-dashed border-border bg-surface-muted p-4 font-heading text-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary` (solid `border-primary` when an item is held, as a cue). Content: the target's picture + name (`sr-only` if `hideLabel`), and, when an item sits on it, that item's picture/name in a `bg-card rounded` chip. `aria-label`: with an item → `t('activities.placedOn', { item: itemName, target: targetName })`, else `targetName`.
   - **Tap flow**: item `onClick`: skip if a drag just ended (`suppressClick` ref, see below); else `setHeldId(heldId === pair.id ? null : pair.id)`. Target `onClick`: if `heldId` → `onAnswerChange(placeItem(answer, heldId, pair.id))`, `setHeldId(null)`; else if an item sits there → `onAnswerChange(removeFromTarget(answer, pair.id))` (back to the pool).
   - **Drag flow** on pool items: `onPointerDown` → `event.currentTarget.setPointerCapture(event.pointerId)`, `setDrag({ itemId, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0 })`. `onPointerMove` (when dragging this item) → update `dx/dy`. `onPointerUp` → if the pointer moved more than 8 px: `const targetId = targetIdAtPoint(event.clientX, event.clientY)`; if found → `onAnswerChange(placeItem(answer, itemId, targetId))`; set `suppressClick.current = true` (reset it in the next item `onClick`); always `setDrag(null)` and `setHeldId(null)`. Moves of 8 px or less count as a tap (the click handler does the work). `onPointerCancel` → `setDrag(null)`.
   - Wrap everything in `<div className="flex flex-col gap-6">`.
3. **`drag-match-template.ts`**: `registerTemplate<DragMatchActivity, MatchAnswer>({ type: 'drag-match', emptyAnswer: () => ({}), isComplete: (activity, answer) => isMatchComplete(activity.pairs.map((pair) => pair.id), answer), isCorrect: (activity, answer) => isMatchCorrect(activity.pairs.map((pair) => pair.id), answer), View: DragMatchView })`.

## Tests to write (don't run; gate M2-TC runs them)
Base: `SAMPLE_ACTIVITIES['drag-match']` (pairs `p1` item "cat" → target 🐱 "cat" (hidden label), `p2` item "dog" → target 🐶 "dog"). The view test imports `'../../../shared/i18n/i18n'` first and renders the view directly with `answer={{}}` and a `vi.fn()` `onAnswerChange` (pass the returned answer back via `rerender` when a test needs two steps). Items and targets have the same names here, so get items with `container.querySelector('[data-item-id="p1"]')` and targets with `container.querySelector('[data-target-id="p1"]')`.
| Test file | Test name | Asserts |
|---|---|---|
| `drag-match-answer.test.ts` | `places an item` | `placeItem({}, 'p1', 'p2')` → `{ p1: 'p2' }` |
| | `a new item sends the old one back` | `placeItem({ p1: 'p2' }, 'p2', 'p2')` → `{ p2: 'p2' }` |
| | `moving an item frees its old target` | `placeItem({ p1: 'p2' }, 'p1', 'p1')` → `{ p1: 'p1' }` |
| | `removes from a target` | `removeFromTarget({ p1: 'p2' }, 'p2')` → `{}` |
| | `complete and correct` | `isMatchComplete(['p1','p2'], { p1: 'p2' })` false; `isMatchCorrect(['p1','p2'], { p1: 'p1', p2: 'p2' })` true; swapped → false |
| `DragMatchView.test.tsx` | `tap an item, then a target` | click item p1 → it has `aria-pressed="true"`; click target p2 → `onAnswerChange({ p1: 'p2' })` |
| | `tap a filled target to take the item back` | `answer={{ p1: 'p2' }}` → item p1 isn't in the pool; target p2's name is `cat, on dog`; click it → `onAnswerChange({})` |
| | `drag an item onto a target` | `vi.spyOn(document, 'elementFromPoint').mockReturnValue(targetP2)` (jsdom: define it first with `document.elementFromPoint = () => null` if missing); `fireEvent.pointerDown(itemP1, { clientX: 0, clientY: 0, pointerId: 1 })`, `fireEvent.pointerMove(itemP1, { clientX: 50, clientY: 80, pointerId: 1 })`, `fireEvent.pointerUp(itemP1, { clientX: 50, clientY: 80, pointerId: 1 })` → `onAnswerChange({ p1: 'p2' })` (stub `setPointerCapture` on `HTMLElement.prototype` if jsdom lacks it) |
| | `locked after a correct answer` | `result="correct"` → every button disabled |
| | `targets are not in answer order` | the target order in the DOM differs from `['p1','p2']` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Drag animations beyond following the pointer, sounds, registering the template (M2-24).

## Report (filled in by the sub-agent)
- **Summary:** Built the `drag-match` activity: pure placement rules, the board view (drag, tap and keyboard), the template registration and the index export. Tests written, not run.
- **Files changed:** `apps/kids/src/features/activities/drag-match/` (drag-match-answer.ts, drag-match-answer.test.ts, DragMatchView.tsx, DragMatchView.test.tsx, drag-match-template.ts, index.ts).
- **Static checks + results:** `pnpm --filter kids typecheck` pass (exit 0); `pnpm lint` pass (exit 0, one pre-existing warning in `shared/ItemPicture.tsx`, not in `owns`); `pnpm format:check` pass (exit 0, after prettier on the new files).
- **Deviations from the card:**
  - `heldId` is cleared only when a real drag (moved more than 8 px) ends. Clearing it on every pointer-up would break the tap toggle, because the click that follows a tap sees the cleared state and re-selects the item.
  - `suppressClick` is also reset on pointer-down, so a drag that ends off the item cannot swallow the next tap.
- **Notes for the next agent:** `tap-choice` (M2-10) was not in this branch, so the view follows the `ChoiceGrid`/`ItemPicture` shared helpers instead. Template is not registered in the player (M2-24).
