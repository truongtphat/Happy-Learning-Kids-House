---
category: delivery
title: "M1-09 UI layout components"
status: in-progress
updated: 2026-12-16
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
  - 02-brand/color-and-eye-comfort.md
id: M1-09
milestone: M1
feature: M1-FB
type: build
wave: 1
depends_on: []
model: haiku
owns: [packages/ui/src/components/ScreenFrame/, packages/ui/src/components/TopBar/, packages/ui/src/components/ChoiceTile/, packages/ui/src/components/IslandCard/, packages/ui/src/index.ts]
---

# M1-09 UI layout components

## Goal
Four reusable child-UI components in `@dreamylearn/ui` that every kids screen will share: the screen frame (content + bottom action bar), the top bar (Home/Back in the same corner), the answer choice tile and the island card. They contain **no user-facing strings**: every label comes in as a prop (apps translate them).

## Files
| File | Purpose |
|---|---|
| `packages/ui/src/components/ScreenFrame/ScreenFrame.tsx` + `.test.tsx` | Page layout |
| `packages/ui/src/components/TopBar/TopBar.tsx` + `.test.tsx` | Home/Back + title |
| `packages/ui/src/components/ChoiceTile/ChoiceTile.tsx` + `.test.tsx` | Answer choice (≥ 96 px) |
| `packages/ui/src/components/IslandCard/IslandCard.tsx` + `.test.tsx` | Island entry on the map |
| `packages/ui/src/index.ts` | Export the components and their prop types |

Rules for all four (from `docs/02-brand/ux-ui-guidelines.md` §2–§5 and the color doc): palette tokens only, no hex values; child targets ≥ 56 px (`min-h-14 min-w-14`), choices ≥ 96 px (`min-h-24 min-w-24`); icons are `aria-hidden` and always paired with a text label; meaning never by color alone; `motion-reduce:` variants on any transition. Write Tailwind class names as **whole literal strings** (no `bg-${x}`), or Tailwind won't generate them.

## Steps
1. **`ScreenFrame`**
```tsx
import type { ReactNode } from 'react';

export type ScreenFrameProps = { topBar?: ReactNode; actionBar?: ReactNode; children: ReactNode };

export function ScreenFrame({ topBar, actionBar, children }: ScreenFrameProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      {topBar}
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-6 md:px-8">{children}</main>
      {actionBar ? (
        // Main action at the bottom: centered on phone, bottom-right on tablet and desktop (guidelines §3).
        <footer className="mx-auto flex w-full max-w-[1200px] justify-center px-4 pb-6 md:justify-end md:px-8">{actionBar}</footer>
      ) : null}
    </div>
  );
}
```

2. **`TopBar`**: props `{ title?: string; homeLabel?: string; onHome?: () => void; backLabel?: string; onBack?: () => void; end?: ReactNode }`.
   Renders `<header className="mx-auto flex w-full max-w-[1200px] items-center gap-3 px-4 pt-4 md:px-8">` with, **in this order on the left**: the Back button (only when `onBack` and `backLabel` are given), the Home button (only when `onHome` and `homeLabel` are given), then the title as `<h1 className="flex-1 truncate font-heading text-3xl md:text-4xl">` (an empty `flex-1` `div` when no title), then `end` (e.g. a language switch).
   Both buttons use the existing `Button` with `variant="secondary"`, `icon` set to `←` / `⌂`, and the label as visible text.

3. **`ChoiceTile`**: props `{ label: string; icon?: ReactNode; state?: 'idle' | 'selected' | 'correct' | 'retry'; stateLabel?: string; onSelect?: () => void; disabled?: boolean }`.
   A `<button type="button">` with `aria-pressed={state === 'selected'}`, classes `flex min-h-24 min-w-24 flex-col items-center justify-center gap-2 rounded-[var(--radius-card)] border-4 p-4 font-heading text-3xl text-ink transition-transform active:scale-95 motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary` plus a state map:
```ts
const STATE_CLASSES = {
  idle: 'border-border bg-card',
  selected: 'border-primary bg-primary-soft',
  correct: 'border-success bg-success-soft',
  retry: 'border-retry bg-retry-soft',
} as const;
const STATE_MARKS = { idle: null, selected: null, correct: '✓', retry: '↻' } as const;
```
   Content: optional `icon` (aria-hidden), the `label`, and for `correct`/`retry` the mark in an `aria-hidden` span **plus** `stateLabel` in a `<span className="sr-only">` (so the state is never color-only, for eyes or screen readers).

4. **`IslandCard`**: props `{ name: string; island: 'language' | 'math' | 'science' | 'logic' | 'stories'; stars?: number; starsLabel?: string; comingSoon?: boolean; comingSoonLabel?: string; onOpen?: () => void; art?: ReactNode }`.
```ts
const ISLAND_EDGE_CLASSES = {
  language: 'border-l-island-language',
  math: 'border-l-island-math',
  science: 'border-l-island-science',
  logic: 'border-l-island-logic',
  stories: 'border-l-island-stories',
} as const;
```
   Shared classes: `flex min-h-24 w-full items-center gap-4 rounded-[var(--radius-card)] border-l-8 bg-card p-4 text-left shadow-soft` + the island edge class. Content: `art` (or nothing), the name in `font-heading text-2xl`, and either:
   - `comingSoon`: render the card as a `<div>` (not a button, not grey, not a lock) with `comingSoonLabel` in `text-ink-soft` and a `🌱` mark (aria-hidden);
   - otherwise a `<button type="button" onClick={onOpen}>` with, when `stars` is given, `<span aria-hidden="true" className="text-reward">★</span>` and `<span>{stars}</span>`, and `aria-label` set to `` `${name}, ${starsLabel}` `` when `starsLabel` is given.
   Add the focus-visible classes from `ChoiceTile` to the button.

5. **`src/index.ts`**: export the four components and their `…Props` types (keep `simple-import-sort` order; `eslint --fix` sorts it).

## Tests to write (don't run; gate M1-TB runs them)
Use `render`, `screen`, `userEvent`, as in `Button.test.tsx`.
| Test file | Test name | Asserts |
|---|---|---|
| `ScreenFrame.test.tsx` | `renders content in main` | `getByRole('main')` contains the child text |
| | `renders the action bar only when given` | without it no `contentinfo`; with it `getByRole('contentinfo')` contains the action |
| `TopBar.test.tsx` | `shows the title as the page heading` | `getByRole('heading', { level: 1, name: 'Math' })` |
| | `calls onHome and onBack` | clicking `Home` / `Back` calls each handler once |
| | `hides buttons without handlers` | no `onBack` → `queryByRole('button', { name: 'Back' })` is null |
| | `puts Back before Home` | the first button in DOM order is Back |
| `ChoiceTile.test.tsx` | `calls onSelect when tapped` | click → handler called once |
| | `marks the selected tile as pressed` | `state="selected"` → `aria-pressed="true"` |
| | `has a choice-sized target` | class contains `min-h-24` and `min-w-24` |
| | `announces correct and retry states in text` | `state="correct" stateLabel="Correct"` → text `Correct` present; `retry` shows `↻` |
| `IslandCard.test.tsx` | `opens the island` | click → `onOpen` called once |
| | `shows stars with an accessible name` | `getByRole('button', { name: 'Language, 2 stars' })` |
| | `coming soon is calm, not a button` | `comingSoon` → no button; `Coming soon` text present |
| | `uses the island marker color` | `island="math"` → element class contains `border-l-island-math` |

## Static checks (all must pass)
- `pnpm --filter @dreamylearn/ui typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `grep -rEn "#[0-9a-fA-F]{3,6}" packages/ui/src --include=*.tsx` → no output

## Out of scope
Screens and routing (M1-06), real art, audio buttons (M2), bottom navigation (M2).

## Report (filled in by the sub-agent)
- **Summary:** Added the four child-UI layout components (ScreenFrame, TopBar, ChoiceTile, IslandCard) with their tests in `@dreamylearn/ui`, and exported them and their prop types from `index.ts`. Components take all labels as props; no user-facing strings.
- **Files changed:** `packages/ui/src/components/{ScreenFrame,TopBar,ChoiceTile,IslandCard}/*.tsx` (component + `.test.tsx` each), `packages/ui/src/index.ts`, this card's Report section.
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/ui typecheck`: exit 0
  - `pnpm lint`: exit 0
  - `pnpm format:check`: exit 0 (after `prettier --write` on the new files)
  - hex grep over `packages/ui/src` `*.tsx`: no matches
- **Deviations from the card:** none in code. Tests were written but not run, per the card. `pnpm install --frozen-lockfile` was needed in the worktree before checks could run; the lockfile did not change.
- **Notes for the next agent:** `IslandId` is exported from `IslandCard` as a type alias for the five island keys. The coming-soon card has no `onOpen` and no button, as specified. Test gate M1-TB runs the tests.
