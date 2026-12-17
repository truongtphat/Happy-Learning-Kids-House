---
category: delivery
title: "M2-14 Rewards: lesson completion view and celebration"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
id: M2-14
milestone: M2
feature: M2-FC
type: build
wave: 1
depends_on: []
model: haiku
owns: [apps/kids/src/features/lesson-player/completion/, apps/kids/src/index.css]
---

# M2-14 Rewards: lesson completion view and celebration

## Goal
The screen content a child sees after the last activity: Nunu, "You did it!", the stars earned as a short celebration (≤ 2 s, off under `prefers-reduced-motion`), and one primary button back to the island. Kind by design: at least one star, no score loss, no comparison ([UX guidelines §6](../../../02-brand/ux-ui-guidelines.md)). The lesson player (M2-24) renders it inside its `ScreenFrame`.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/lesson-player/completion/StarRow.tsx` + `.test.tsx` | Filled/empty stars with a text alternative |
| `apps/kids/src/features/lesson-player/completion/CompletionView.tsx` + `.test.tsx` | The completion content + action |
| `apps/kids/src/features/lesson-player/completion/index.ts` | Exports both |
| `apps/kids/src/index.css` | `star-pop` keyframes |

Strings: the keys `completion.title`, `completion.stars` (plural, `{{count}}` and `{{max}}`), `completion.continue`, `completion.nunuLabel` already exist in `en.json` / `vi.json`. Don't edit the locale files.

## Steps
1. **`index.css`**: append (keep everything that's there):
```css
@keyframes star-pop {
  0% { transform: scale(0.4); opacity: 0; }
  70% { transform: scale(1.15); opacity: 1; }
  100% { transform: scale(1); opacity: 1; }
}
@utility animate-star-pop {
  animation: star-pop 400ms ease-out both;
}
```
2. **`StarRow.tsx`**
```tsx
export type StarRowProps = { stars: number; max: number; label: string; animate?: boolean };

export function StarRow({ stars, max, label, animate = false }: StarRowProps) {
  return (
    <p className="flex items-center justify-center gap-3">
      <span className="sr-only">{label}</span>
      {Array.from({ length: max }, (_, index) => {
        const filled = index < stars;
        return (
          <span
            key={index}
            aria-hidden="true"
            data-filled={filled}
            className={`text-6xl md:text-7xl ${filled ? 'text-reward' : 'text-border'} ${
              animate && filled ? 'animate-star-pop motion-reduce:animate-none' : ''
            }`}
            // Stars appear one after another; 3 × 300 ms + 400 ms stays under the 2 s limit.
            style={animate && filled ? { animationDelay: `${index * 300}ms` } : undefined}
          >
            {filled ? '★' : '☆'}
          </span>
        );
      })}
    </p>
  );
}
```
3. **`CompletionView.tsx`** exports two components (one primary action per screen, placed in the player's `ScreenFrame` action bar, so the button is separate):
   - `CompletionView({ stars, maxStars }: { stars: number; maxStars: number })`: uses `useTranslation()` and returns `<div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">` holding `<ArtPlaceholder label={t('completion.nunuLabel')} className="h-32 w-32" />` (from `../../../shared/ui/ArtPlaceholder`), `<h2 className="font-heading text-4xl md:text-5xl">{t('completion.title')}</h2>` and `<StarRow stars={stars} max={maxStars} label={t('completion.stars', { count: stars, max: maxStars })} animate />`.
   - `CompletionAction({ onContinue }: { onContinue: () => void })`: `<Button size="lg" icon="→" onClick={onContinue}>{t('completion.continue')}</Button>` (`Button` from `@dreamylearn/ui`).
4. **`index.ts`**: `export { CompletionAction, CompletionView } from './CompletionView'; export { StarRow } from './StarRow';` (+ prop types).

## Tests to write (don't run; gate M2-TC runs them)
Import `'../../../shared/i18n/i18n'` first (as `LessonScreen.test.tsx` does); render without a router.
| Test file | Test name | Asserts |
|---|---|---|
| `StarRow.test.tsx` | `shows filled and empty stars` | `stars=2 max=3` → 2 elements with `data-filled="true"`, 1 with `"false"` |
| | `has a text alternative` | `getByText('2 of 3 stars')` exists (sr-only) |
| | `animates only when asked` | `animate` → filled stars have class `animate-star-pop` and `motion-reduce:animate-none`; without → no `animate-star-pop` |
| `CompletionView.test.tsx` | `celebrates the finished lesson` | heading `You did it!` and text `3 of 3 stars` |
| | `the action goes back to the island` | `<CompletionAction onContinue={fn} />` → click `Back to the island` calls `fn` once |
| | `speaks Vietnamese` | after `await i18n.changeLanguage('vi')` → heading `Con làm được rồi!` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0 (the `@utility` compiles)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `grep -rEn "#[0-9a-fA-F]{3,6}" apps/kids/src/features` → no output

## Out of scope
Sticker/reward collection and the rewards page (M6), sounds, XP display, using the view in the player (M2-24).

## Report (filled in by the sub-agent)
- **Summary:** Built the lesson completion view (Nunu placeholder, "You did it!", animated star row with sr-only text, one primary "Back to the island" action) and the `star-pop` keyframes. Tests written, not run.
- **Files changed:** `apps/kids/src/index.css` (appended keyframes and `animate-star-pop` utility); `apps/kids/src/features/lesson-player/completion/` (`StarRow.tsx`, `CompletionView.tsx`, `index.ts`, `StarRow.test.tsx`, `CompletionView.test.tsx`); this card's Report.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm --filter kids build` exit 0; `pnpm lint` exit 0 (after `eslint --fix` import sort in `CompletionView.tsx`); `pnpm format:check` exit 0 (after prettier on owned files); `grep -rEn "#[0-9a-fA-F]{3,6}" apps/kids/src/features` no output.
- **Deviations from the card:** Worktree branch was reset onto `milestone/m2` before starting (the base branch) since it was created from `main`. Removed the card's side-effect i18n import from `CompletionView.test.tsx` and used the default `i18n` import instead (same module, avoids a duplicate import). Prettier and eslint fixers were applied only to owned paths.
- **Notes for the next agent:** `completion.stars` is stored as `stars_one`/`stars_other` in the locales, which i18next resolves from `count`, so no locale edit was needed. The `status` front-matter was left as `in-progress` for the orchestrator.
