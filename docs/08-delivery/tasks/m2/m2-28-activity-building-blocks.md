---
category: delivery
title: "M2-28 Activity building blocks: item picture and choice grid"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
  - 03-content/lesson-pack-format.md
id: M2-28
milestone: M2
feature: M2-FC
type: build
wave: 2
depends_on: [M2-01, M2-02]
model: haiku
owns: [packages/ui/src/components/ChoiceTile/, apps/kids/src/features/activities/shared/ItemPicture.tsx, apps/kids/src/features/activities/shared/ItemPicture.test.tsx, apps/kids/src/features/activities/shared/ChoiceGrid.tsx, apps/kids/src/features/activities/shared/ChoiceGrid.test.tsx]
---

# M2-28 Activity building blocks: item picture and choice grid

## Goal
Shared pieces for the activity templates, so the five templates don't repeat code:
- **`ItemPicture`**: the picture part of an item (its `image` file or its emoji `symbol`), decorative because the item's label is its accessible name ([template fields](../../../03-content/lesson-pack-format.md#template-fields-schema-v1)).
- **`ChoiceGrid`**: 2–4 answer tiles, used by `listen-and-pick`, `tap-choice` and `count-objects`.
- **`ChoiceTile`** gets `labelHidden`, so a picture-only choice (`hideLabel: true`) still has a screen-reader name.

## Files
| File | Purpose |
|---|---|
| `packages/ui/src/components/ChoiceTile/ChoiceTile.tsx` + `.test.tsx` | Add `labelHidden` |
| `apps/kids/src/features/activities/shared/ItemPicture.tsx` + `.test.tsx` | `ItemPicture`, `itemName` |
| `apps/kids/src/features/activities/shared/ChoiceGrid.tsx` + `.test.tsx` | `ChoiceGrid` |

## Steps
1. **`ChoiceTile`**: add `labelHidden?: boolean` to `ChoiceTileProps` (default `false`) and render the label as `<span className={labelHidden ? 'sr-only' : undefined}>{label}</span>`. Nothing else changes.
2. **`ItemPicture.tsx`**
```tsx
import type { Item } from '@dreamylearn/lesson-schema';

import type { Language } from '../../../shared/i18n/i18n';
import { localize } from '../../../shared/i18n/localize';

export function itemName(item: Item, language: Language): string {
  return localize(item.label, language);
}

export type ItemPictureProps = { item: Item; assetUrl: (file: string) => string; size?: 'md' | 'lg' };

const IMAGE_SIZE = { md: 'h-16 w-16', lg: 'h-24 w-24 md:h-28 md:w-28' } as const;
const SYMBOL_SIZE = { md: 'text-5xl', lg: 'text-6xl md:text-7xl' } as const;

/** Decorative: the item's label is its accessible name, given by the caller. */
export function ItemPicture({ item, assetUrl, size = 'md' }: ItemPictureProps) {
  if (item.image) {
    return <img src={assetUrl(item.image)} alt="" aria-hidden="true" className={`${IMAGE_SIZE[size]} object-contain`} />;
  }
  if (item.symbol) {
    return <span aria-hidden="true" className={`${SYMBOL_SIZE[size]} leading-none`}>{item.symbol}</span>;
  }
  return null;
}
```
3. **`ChoiceGrid.tsx`**
```tsx
import type { Choice } from '@dreamylearn/lesson-schema';
import { ChoiceTile, type ChoiceTileState } from '@dreamylearn/ui';

import type { Language } from '../../../shared/i18n/i18n';
import { ItemPicture, itemName } from './ItemPicture';

export type ChoiceGridProps = {
  choices: Choice[];
  selectedId: string | null;
  result: 'none' | 'correct' | 'retry';
  onSelect: (choiceId: string) => void;
  language: Language;
  assetUrl: (file: string) => string;
  stateLabels: { correct: string; retry: string };
};

// One row on tablet and desktop, 2 × 2 on phone (M1-06 layout).
const COLUMNS = { 2: 'md:grid-cols-2', 3: 'md:grid-cols-3', 4: 'md:grid-cols-4' } as const;
```
   Component: `<div className={`grid grid-cols-2 gap-4 ${COLUMNS[choices.length as 2 | 3 | 4] ?? 'md:grid-cols-4'}`}>` with one `ChoiceTile` per choice:
   - `label={itemName(choice, language)}`, `labelHidden={choice.hideLabel}`, `icon={choice.image || choice.symbol ? <ItemPicture item={choice} assetUrl={assetUrl} size="lg" /> : undefined}`
   - `state`: for the selected choice `result === 'correct' ? 'correct' : result === 'retry' ? 'retry' : 'selected'`; others `'idle'` (type `ChoiceTileState`)
   - `stateLabel={result === 'correct' ? stateLabels.correct : stateLabels.retry}`
   - `disabled={result === 'correct'}` (the answer is locked once right)
   - `onSelect={() => onSelect(choice.id)}`

## Tests to write (don't run; gates M2-TC runs them)
Kids tests import `'../../../shared/i18n/i18n'` first. Use the choices of `SAMPLE_ACTIVITIES['tap-choice']` from `@dreamylearn/lesson-schema/testing`.
| Test file | Test name | Asserts |
|---|---|---|
| `ChoiceTile.test.tsx` (add) | `a hidden label is still the accessible name` | `labelHidden` → `getByRole('button', { name: 'Cat' })` exists; the label span has class `sr-only` |
| `ItemPicture.test.tsx` | `shows the emoji symbol` | item `{ label: 'apple', symbol: '🍎' }` → text `🍎` with `aria-hidden="true"` |
| | `prefers the image` | item with `image: 'cat.webp'` → an `img` with `src` `/packs/x/cat.webp` (assetUrl prefixes) and `alt=""` |
| | `renders nothing without a picture` | label only → `container` is empty |
| | `itemName translates` | `itemName({ label: { en: 'cat', vi: 'con mèo' } }, 'vi')` → `'con mèo'` |
| `ChoiceGrid.test.tsx` | `selects a choice` | click `B` → `onSelect('c2')` |
| | `shows the check result on the selected tile` | `selectedId='c2' result='correct'` → button `B` contains text `Correct` (sr label) and every tile is disabled |
| | `marks a retry kindly` | `selectedId='c1' result='retry'` → button `A` contains `↻` and `Try again`; tiles stay enabled |
| | `picture-only choices keep a name` | a choice `{ id: 'c9', label: 'cat', symbol: '🐱', hideLabel: true }` → `getByRole('button', { name: /cat/ })` |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/ui typecheck` → exit 0 · `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `grep -rEn "#[0-9a-fA-F]{3,6}" apps/kids/src/features packages/ui/src --include=*.tsx` → no output

## Out of scope
The activity templates themselves (M2-09…M2-13), audio buttons.

## Report (filled in by the sub-agent)
- **Summary:** Added `labelHidden` to `ChoiceTile` (sr-only label, still the accessible name). Added `ItemPicture` + `itemName` and `ChoiceGrid` under `apps/kids/src/features/activities/shared/`, with their tests. Tests were written but not run.
- **Files changed:** `packages/ui/src/components/ChoiceTile/ChoiceTile.tsx`, `ChoiceTile.test.tsx`; new `apps/kids/src/features/activities/shared/ItemPicture.tsx`, `ItemPicture.test.tsx`, `ChoiceGrid.tsx`, `ChoiceGrid.test.tsx`.
- **Static checks + results:** `pnpm --filter @dreamylearn/ui typecheck` pass; `pnpm --filter kids typecheck` pass; `pnpm lint` pass (exit 0, 1 warning); `pnpm format:check` pass; hex-colour grep no output.
- **Deviations from the card:** `apps/kids/src/features/activities/shared/` did not exist, so it was created. `itemName` lives in `ItemPicture.tsx` as the card says; this triggers the `react-refresh/only-export-components` warning (not an error).
- **Notes for the next agent:** Tests (ChoiceTile, ItemPicture, ChoiceGrid) are unrun and belong to the M2-TC gate. The warning could be cleared by moving `itemName` into its own module, if the orchestrator wants that.
