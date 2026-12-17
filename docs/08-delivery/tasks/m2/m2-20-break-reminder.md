---
category: delivery
title: "M2-20 Eye health: gentle 15-minute break reminder"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/color-and-eye-comfort.md
id: M2-20
milestone: M2
feature: M2-FC
type: build
wave: 1
depends_on: []
model: haiku
owns: [apps/kids/src/features/eye-health/, apps/kids/src/app/App.tsx]
---

# M2-20 Eye health: gentle 15-minute break reminder

## Goal
After about 15 minutes of play, Nunu asks the child to rest their eyes and look far away. The pause lasts 20 seconds, then the child continues. It's friendly, never punishing, and calm under `prefers-reduced-motion` ([eye-health rules](../../../02-brand/color-and-eye-comfort.md#4-eye-health-features-product-rules)). Play time counts only while the app is visible.

"Short lessons" (3–5 minutes) are enforced on the content side by M2-15's validation, not here.

## Files
| File | Purpose |
|---|---|
| `features/eye-health/play-time.ts` + `.test.ts` | Pure play-time rules + storage format |
| `features/eye-health/use-break-reminder.ts` | Hook: counts visible time, says when a break is due |
| `features/eye-health/BreakReminder.tsx` + `.test.tsx` | The overlay |
| `features/eye-health/index.ts` | Exports `BreakReminder` |
| `app/App.tsx` | Mount `BreakReminder` next to the router |

`features/…` and `app/…` are under `apps/kids/src/`. Strings `break.title`, `break.message`, `break.resting`, `break.continue`, `break.nunuLabel` already exist; don't edit the locale files.

## Steps
1. **`play-time.ts`**
```ts
export const BREAK_INTERVAL_SECONDS = 15 * 60;
export const BREAK_PAUSE_SECONDS = 20;
export const TICK_SECONDS = 10;
export const PLAY_TIME_KEY = 'dreamylearn.playTime';

export type PlayTime = { date: string; playedSeconds: number; lastBreakAtSeconds: number };

export function today(now: Date): string {
  return now.toISOString().slice(0, 10);
}

/** A new day starts from zero. */
export function readPlayTime(raw: string | null, now: Date): PlayTime {
  const fresh = { date: today(now), playedSeconds: 0, lastBreakAtSeconds: 0 };
  if (!raw) return fresh;
  try {
    const parsed = JSON.parse(raw) as Partial<PlayTime>;
    if (parsed.date !== fresh.date) return fresh;
    return {
      date: fresh.date,
      playedSeconds: Number(parsed.playedSeconds) || 0,
      lastBreakAtSeconds: Number(parsed.lastBreakAtSeconds) || 0,
    };
  } catch {
    return fresh;
  }
}

export function addPlay(playTime: PlayTime, seconds: number): PlayTime {
  return { ...playTime, playedSeconds: playTime.playedSeconds + seconds };
}

export function isBreakDue(playTime: PlayTime): boolean {
  return playTime.playedSeconds - playTime.lastBreakAtSeconds >= BREAK_INTERVAL_SECONDS;
}

export function takeBreak(playTime: PlayTime): PlayTime {
  return { ...playTime, lastBreakAtSeconds: playTime.playedSeconds };
}
```
2. **`use-break-reminder.ts`**: `useBreakReminder(): { breakDue: boolean; finishBreak: () => void }`.
   - Every `TICK_SECONDS` (`setInterval`), if `document.visibilityState === 'visible'` and no break is showing: `addPlay` 10 s, save to `localStorage[PLAY_TIME_KEY]` (`JSON.stringify`), and set `breakDue` when `isBreakDue`. Read the stored value with `readPlayTime(localStorage.getItem(PLAY_TIME_KEY), new Date())` on every tick, so a new day resets.
   - `finishBreak`: save `takeBreak(...)`, set `breakDue` false.
   - Clear the interval on unmount. Wrap `localStorage` calls in `try/catch` (private mode); on failure keep counting in memory.
3. **`BreakReminder.tsx`**: uses `useBreakReminder()` and `useTranslation()`. When `breakDue` is false, render `null`. Otherwise:
   - A full-screen layer `<div className="fixed inset-0 z-50 flex items-center justify-center bg-paper/95 p-6">` with `<div role="dialog" aria-modal="true" aria-labelledby="break-title" className="flex max-w-lg flex-col items-center gap-6 rounded-[var(--radius-card)] bg-card p-8 text-center shadow-soft">`.
   - Inside: `<ArtPlaceholder label={t('break.nunuLabel')} className="h-32 w-32" />`, `<h2 id="break-title" className="font-heading text-3xl">{t('break.title')}</h2>`, `<p className="text-xl">{t('break.message')}</p>`.
   - A local `secondsLeft` state starting at `BREAK_PAUSE_SECONDS`, counted down once per second with `setInterval` (cleared at 0 and on unmount). While `secondsLeft > 0`: a calm progress bar (`<div className="h-3 w-full overflow-hidden rounded-full bg-surface-muted"><div className="h-full bg-primary-soft" style={{ width: `${(1 - secondsLeft / BREAK_PAUSE_SECONDS) * 100}%` }} /></div>`, no transition classes so nothing moves smoothly under reduced motion either; it only steps once a second) and `<p className="text-ink-soft">{t('break.resting')}</p>`. No numbers are shown (no timer pressure).
   - When `secondsLeft === 0`: `<Button size="lg" icon="▶" onClick={finishBreak} autoFocus>{t('break.continue')}</Button>`.
4. **`index.ts`**: `export { BreakReminder } from './BreakReminder';`
5. **`App.tsx`**: render `<><RouterProvider router={router} /><BreakReminder /></>`.

## Tests to write (don't run; gate M2-TC runs them)
`BreakReminder.test.tsx` imports `'../../shared/i18n/i18n'` and uses `vi.useFakeTimers()` with `afterEach(() => vi.useRealTimers())`. Use `act(() => vi.advanceTimersByTime(ms))`, and `fireEvent.click` (not `userEvent`, which waits on real timers).
| Test file | Test name | Asserts |
|---|---|---|
| `play-time.test.ts` | `starts fresh without saved data` | `readPlayTime(null, date)` → 0 / 0 with today's date |
| | `starts fresh on a new day` | saved yesterday → `playedSeconds: 0` |
| | `ignores broken saved data` | `readPlayTime('{oops', date)` → fresh |
| | `break is due after 15 minutes` | `isBreakDue({ playedSeconds: 900, lastBreakAtSeconds: 0 })` true; 890 false |
| | `taking a break resets the interval` | `isBreakDue(takeBreak({ playedSeconds: 900, … }))` false; then +900 → true |
| `BreakReminder.test.tsx` | `stays hidden before 15 minutes` | advance 14 min → `queryByRole('dialog')` null |
| | `asks for a break after 15 minutes` | advance 15 min → dialog with `Let's rest our eyes!` |
| | `continue appears after the pause` | after the dialog shows: no `Keep playing` button; advance 20 s → button present; click → dialog gone |
| | `does not count hidden time` | `Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })`, advance 20 min → no dialog (restore `'visible'` after) |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
The parent daily time limit and eye-care tips (parent area, M3+), sounds, real Nunu art.

## Report (filled in by the sub-agent)
- **Summary:** Added the 15-minute eye-health break reminder: pure play-time rules, a visibility-aware hook that counts play time in localStorage, and a calm overlay with a 20-second pause and a Continue button. Mounted in App next to the router. Tests written per the card, not run.
- **Files changed:** `apps/kids/src/features/eye-health/` (play-time.ts, play-time.test.ts, use-break-reminder.ts, BreakReminder.tsx, BreakReminder.test.tsx, index.ts), `apps/kids/src/app/App.tsx`, this card's Report section.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (after eslint --fix on owned files: import sort); `pnpm format:check` exit 0 (after prettier --write on owned files).
- **Deviations from the card:** None in behavior. Ran `pnpm install --frozen-lockfile` in the worktree to get node_modules for the static checks. Fixed import order and formatting only in owned files.
- **Notes for the next agent:** The `break.*` strings were used as-is from en.json; vi.json was not checked for those keys. Test gate M2-TC should confirm `vi.json` has `break.*` keys. The worktree branch was fast-forwarded to milestone/m2 (99c710d) before the work, because the card lived there.
