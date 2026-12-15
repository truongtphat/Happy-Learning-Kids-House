---
category: delivery
title: "M1-06 Prototype screens: map, island, lesson"
status: in-progress
updated: 2026-12-16
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
id: M1-06
milestone: M1
feature: M1-FB
type: build
wave: 2
depends_on: [M1-04, M1-09]
model: haiku
owns: [apps/kids/src/app/, apps/kids/src/features/, apps/kids/src/shared/fixtures/, apps/kids/src/locales/]
---

# M1-06 Prototype screens: map, island, lesson

## Goal
Clickable low-fi screens in `apps/kids` for the child journey **Welcome → World map → Island → Lesson**, built from the M1-09 components with **placeholder art** (calm muted boxes) and fixture data. They must work at phone, iPad (portrait + landscape) and desktop widths. M2 replaces the fixtures with real lesson packs and the boxes with real art.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/shared/fixtures/islands.ts` | Fixture islands, levels, one lesson |
| `apps/kids/src/shared/ui/ArtPlaceholder.tsx` | Muted box standing in for art |
| `apps/kids/src/features/world-map/WorldMapScreen.tsx` + `.test.tsx` | Map: 5 island cards |
| `apps/kids/src/features/island/IslandScreen.tsx` + `.test.tsx` | Island: level path |
| `apps/kids/src/features/lesson/LessonScreen.tsx` + `.test.tsx` | One listen-and-pick style activity |
| `apps/kids/src/features/welcome/WelcomeScreen.tsx` | Add the "Start" primary button |
| `apps/kids/src/app/App.tsx` | Routes |
| `apps/kids/src/locales/en.json`, `vi.json` | All new strings, both languages |

## Steps
1. **Fixtures** (`islands.ts`). Text is a translation key, not a string:
```ts
export type IslandId = 'language' | 'math' | 'science' | 'logic' | 'stories';
export type FixtureLevel = { id: string; titleKey: string; lessonId: string; stars: number };
export type FixtureIsland = { id: IslandId; nameKey: string; playable: boolean; levels: FixtureLevel[] };

export const FIXTURE_ISLANDS: FixtureIsland[] = [
  { id: 'language', nameKey: 'islands.language', playable: true, levels: [
    { id: 'lang-1', titleKey: 'levels.letters', lessonId: 'lang-alpha-01', stars: 2 },
    { id: 'lang-2', titleKey: 'levels.sounds', lessonId: 'lang-alpha-01', stars: 0 },
    { id: 'lang-3', titleKey: 'levels.words', lessonId: 'lang-alpha-01', stars: 0 },
  ] },
  { id: 'math', nameKey: 'islands.math', playable: true, levels: [
    { id: 'math-1', titleKey: 'levels.counting', lessonId: 'lang-alpha-01', stars: 0 },
    { id: 'math-2', titleKey: 'levels.adding', lessonId: 'lang-alpha-01', stars: 0 },
  ] },
  { id: 'science', nameKey: 'islands.science', playable: false, levels: [] },
  { id: 'logic', nameKey: 'islands.logic', playable: false, levels: [] },
  { id: 'stories', nameKey: 'islands.stories', playable: false, levels: [] },
];

export function findIsland(id: string | undefined): FixtureIsland | undefined {
  return FIXTURE_ISLANDS.find((island) => island.id === id);
}

/** Prototype lesson: "Which one is the letter A?" */
export const FIXTURE_LESSON = { promptKey: 'lesson.prompt', choices: ['A', 'B', 'C', 'D'], correctChoice: 'A' } as const;
```

2. **`ArtPlaceholder`**: `({ label, className = '' }: { label: string; className?: string }) => <div role="img" aria-label={label} className={\`rounded-[var(--radius-card)] bg-surface-muted ${className}\`} />`

3. **Routes** (`App.tsx`, keep `createBrowserRouter`): `/` → `WelcomeScreen`, `/map` → `WorldMapScreen`, `/island/:islandId` → `IslandScreen`, `/lesson/:lessonId` → `LessonScreen`, `*` → `<Navigate to="/" replace />`. Export the route array as `appRoutes` so tests can use `createMemoryRouter(appRoutes, { initialEntries: [...] })`; `App` keeps working as before.

4. **`WelcomeScreen`**: keep everything; add `<Button size="lg" onClick={() => navigate('/map')}>{t('welcome.start')}</Button>` (icon `▶`) as the **only primary** button; the language button stays `secondary`.

5. **`WorldMapScreen`**: `ScreenFrame` with `TopBar title={t('map.title')}` (no Home/Back: this is home). Content: an `ArtPlaceholder` for the map (`label={t('map.artLabel')}`, `className="h-40 md:h-64"`), then a list (`<ul>`) of `IslandCard`s, one per fixture island, in a grid: `grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3`. Playable islands: `stars` = sum of level stars, `starsLabel={t('map.stars', { count })}`, `onOpen` → `navigate(\`/island/${id}\`)`. Others: `comingSoon`, `comingSoonLabel={t('map.comingSoon')}`. No action bar.

6. **`IslandScreen`**: `findIsland(useParams().islandId)`. Not found or not playable → `ScreenFrame` with a TopBar (Home only) and a kind message `t('island.notFound')` plus a primary button `t('common.backToMap')` → `/map` (no dead ends). Found → TopBar with `title` = island name, Back → `navigate(-1)`, Home → `/map`. Content: `ArtPlaceholder` (`h-32 md:h-48`), then an ordered list (`<ol>`) of levels as `Button variant="secondary"` rows (`w-full justify-start`), each showing `n.` + level title + `★ stars` (star `aria-hidden`), with `aria-label={t('island.levelLabel', { number, title, count: stars })}`. Action bar: primary `t('island.play')` (icon `▶`) that opens the **first level with 0 stars** (or the first level) → `/lesson/<lessonId>`.

7. **`LessonScreen`**: local state `selected: string | null` and `result: 'none' | 'correct' | 'retry'`. TopBar: Home → `/map` and Back → `navigate(-1)`. Content: Nunu `ArtPlaceholder` (`label={t('lesson.nunuLabel')}`, `h-24 w-24`), the prompt `<p className="font-heading text-[length:var(--text-prompt)]">`, then the 4 `ChoiceTile`s in `grid grid-cols-2 gap-4 md:grid-cols-4` (2×2 on phone, one row on tablet+). Tile state: after a check, the selected tile shows `correct` or `retry`; otherwise `selected`/`idle`; `stateLabel` = `t('lesson.correct')` / `t('lesson.tryAgain')`. Choosing a tile after a `retry` resets `result` to `none`. Below the tiles, a feedback line in a soft panel (`bg-success-soft` or `bg-retry-soft`, text `ink`, with `role="status"`): `t('lesson.correctMessage')` or `t('lesson.retryMessage')`. Action bar, exactly one primary button: `result === 'correct'` → `t('lesson.next')` (icon `→`) navigating back to the island (`navigate(-1)`); otherwise `t('lesson.check')` (icon `✓`), `disabled` until a tile is selected.

8. **Locales**: add these keys to `en.json` and the Vietnamese to `vi.json` (same keys; mark the vi file's new lines only if unsure — JSON has no comments, so instead list unsure strings in your report):
| Key | EN | VI |
|---|---|---|
| `welcome.start` | Start | Bắt đầu |
| `common.backToMap` | Back to the map | Về bản đồ |
| `nav.home` | Home | Trang chính |
| `nav.back` | Back | Quay lại |
| `map.title` | Your world | Thế giới của em |
| `map.artLabel` | Map of the islands | Bản đồ các hòn đảo |
| `map.stars_one` / `map.stars_other` | {{count}} star / {{count}} stars | {{count}} ngôi sao (both keys) |
| `map.comingSoon` | Coming soon! | Sắp ra mắt! |
| `islands.language` … `islands.stories` | Language, Math, Science, Logic, Stories | Ngôn ngữ, Toán, Khoa học, Tư duy, Truyện |
| `levels.letters`, `levels.sounds`, `levels.words`, `levels.counting`, `levels.adding` | Letters, Sounds, Words, Counting, Adding | Chữ cái, Âm, Từ, Đếm, Phép cộng |
| `island.notFound` | Let's go back and pick an island. | Mình quay lại chọn đảo nhé. |
| `island.play` | Play | Chơi |
| `island.levelLabel_one` / `_other` | Level {{number}}: {{title}}, {{count}} star / stars | Cấp {{number}}: {{title}}, {{count}} ngôi sao (both keys) |
| `lesson.nunuLabel` | Nunu | Nunu |
| `lesson.prompt` | Which one is the letter A? | Đâu là chữ A? |
| `lesson.check` | Check | Kiểm tra |
| `lesson.next` | Next | Tiếp theo |
| `lesson.correct` | Correct | Đúng rồi |
| `lesson.tryAgain` | Try again | Thử lại |
| `lesson.correctMessage` | Great job! | Giỏi lắm! |
| `lesson.retryMessage` | Almost! Let's try again. | Gần đúng rồi! Mình thử lại nhé. |
   The existing `locales.test.ts` checks both files have the same keys, so add the `_one`/`_other` pairs to **both** files.

## Tests to write (don't run; gate M1-TB runs them)
Render with `render(<RouterProvider router={createMemoryRouter(appRoutes, { initialEntries: ['/…'] })} />)` and `import '../../shared/i18n/i18n'` first, like `WelcomeScreen.test.tsx`.
| Test file | Test name | Asserts |
|---|---|---|
| `WorldMapScreen.test.tsx` | `shows all five islands` | 5 list items; `Language` and `Math` are buttons |
| | `marks unplayable islands as coming soon` | `getAllByText('Coming soon!')` has length 3 |
| | `opens an island` | click the `Language, 2 stars` button → heading `Language` |
| `IslandScreen.test.tsx` | `lists the island levels` | at `/island/language`: 3 list items in the `<ol>` |
| | `plays the first unfinished level` | click `Play` → text `Which one is the letter A?` visible |
| | `unknown islands are not a dead end` | at `/island/nope`: `Back to the map` button → heading `Your world` |
| `LessonScreen.test.tsx` | `check is disabled until a choice is picked` | `Check` disabled; click `A` → enabled |
| | `praises a correct answer` | pick `A`, Check → status `Great job!`, `Next` button shown, `Check` gone |
| | `kindly asks to retry a wrong answer` | pick `B`, Check → status `Almost! Let's try again.`; no `Next` |
| | `has exactly one primary action` | `container.querySelectorAll('footer button')` length 1 |
| `WelcomeScreen.test.tsx` (add one test, keep the rest) | `starts the journey` | click `Start` → heading `Your world` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0
- `pnpm --filter kids size` → under the 150 KB limit
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `grep -rEn "#[0-9a-fA-F]{3,6}" apps/kids/src --include=*.tsx` → no output

## Out of scope
Real art, audio, lesson-pack loading, progress saving, bottom navigation, animations (all M2).

## Report (filled in by the sub-agent)
- **Summary:** Built the Welcome → Map → Island → Lesson prototype in `apps/kids` from the M1-09 components, fixtures and placeholder art; routes exported as `appRoutes`; all new strings added to `en.json` and `vi.json`.
- **Files changed:** `apps/kids/src/shared/fixtures/islands.ts`, `apps/kids/src/shared/ui/ArtPlaceholder.tsx`, `apps/kids/src/features/world-map/WorldMapScreen.tsx` + `.test.tsx`, `apps/kids/src/features/island/IslandScreen.tsx` + `.test.tsx`, `apps/kids/src/features/lesson/LessonScreen.tsx` + `.test.tsx`, `apps/kids/src/features/welcome/WelcomeScreen.tsx` + `.test.tsx` (one test added), `apps/kids/src/app/App.tsx`, `apps/kids/src/locales/en.json`, `apps/kids/src/locales/vi.json`.
- **Static checks + results:**
  - `pnpm --filter kids typecheck` → pass (exit 0)
  - `pnpm --filter kids build` → pass (exit 0)
  - `pnpm --filter kids size` → pass, 119.98 kB gzipped (limit 150 kB)
  - `pnpm lint` → pass (exit 0), 1 warning: `react-refresh/only-export-components` on `apps/kids/src/app/App.tsx` (exports `appRoutes`)
  - `pnpm format:check` → pass
  - `grep -rEn "#[0-9a-fA-F]{3,6}" apps/kids/src --include=*.tsx` → no output
- **Deviations from the card:**
  - Tests were not run (per the card). `WelcomeScreen.test.tsx` gained the `starts the journey` test using `createMemoryRouter(appRoutes)`; existing tests still use `<App />`.
  - `eslint --fix` and `prettier --write` reformatted the new files (import order, line wrapping). Nothing outside `owns` changed.
  - `LessonScreen` tile state is computed in a helper (`tileState`) and the Check button handler is inline; no behavior change from the card.
- **Notes for the next agent:**
  - `appRoutes` is exported from `App.tsx`, which triggers the react-refresh warning. Moving routes into their own module (e.g. `app/routes.tsx`) would clear it; left as the card specifies.
  - Strings needing a native-speaker check in `vi.json` (no `// TODO(review-vi)` possible in JSON): all Vietnamese values, notably `island.notFound`, `lesson.retryMessage`, `island.levelLabel_*`, `islands.logic` ("Tư duy").
  - `IslandCard` from `@dreamylearn/ui` renders the coming-soon label as its own text node, so `getAllByText('Coming soon!')` matches as the card expects.
  - Lesson "Next" goes back to the island (`navigate(-1)`) as specified; M2 will replace this with real next-level routing.
