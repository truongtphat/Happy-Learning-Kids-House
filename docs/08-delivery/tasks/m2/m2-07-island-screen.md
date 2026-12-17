---
category: delivery
title: "M2-07 Island screen: level path, you are here, prefetch"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
  - 04-architecture/overview.md
id: M2-07
milestone: M2
feature: M2-FD
type: build
wave: 5
depends_on: [M2-06, M2-24]
model: haiku
owns: [apps/kids/src/features/island/, apps/kids/src/shared/fixtures/]
---

# M2-07 Island screen: level path, you are here, prefetch

## Goal
The island screen shows the island art, its levels with their lessons as a path (stars per lesson from local progress), marks the **next** lesson with "You are here" ([UX §5](../../../02-brand/ux-ui-guidelines.md): Nunu stands on the current level), and has one primary **Play** button for that lesson. While the child is here, it **prefetches** the next lesson packs in the background on a good connection ([overview](../../../04-architecture/overview.md): the next 1–2 packs), so they play offline later. It replaces the last use of the M1 fixtures, which are then deleted.

## Files
| File | Purpose |
|---|---|
| `features/island/IslandScreen.tsx` | Rewritten |
| `features/island/LessonPath.tsx` | Levels + lesson buttons |
| `features/island/prefetch-next.ts` + `.test.ts` | Which packs/files to prefetch, and doing it |
| `features/island/IslandScreen.test.tsx` | Rewritten tests |
| `shared/fixtures/` | **Delete** (no users left) |

`features/…` and `shared/…` are under `apps/kids/src/`.

## Steps
1. **`prefetch-next.ts`**
```ts
import { type Catalog, type LessonRef, nextLessons, selectPackFiles } from '@dreamylearn/lesson-schema';

import { contentLanguage, preferredVoice, resolveAudio, VOICES } from '../audio';
import { browserConnection, loadManifest, prefetchFiles, shouldPrefetch } from '../packs';
import type { Language } from '../../shared/i18n/i18n';

const PREFETCH_COUNT = 2;

/** The lesson to play next and the one after it. */
export function lessonsToPrefetch(catalog: Catalog, next: LessonRef): LessonRef[] {
  return [next, ...nextLessons(catalog, next.lessonId, PREFETCH_COUNT - 1)];
}

/** Same fallback order as playback, so the downloaded voice is the one that will play. */
export function pickVoice(language: Language, voiceIds: string[]): string | undefined {
  const slot = { [language]: Object.fromEntries(voiceIds.map((id) => [id, id])) };
  return resolveAudio(slot, language, preferredVoice(language), VOICES)?.voiceId;
}

export async function prefetchLessons(refs: LessonRef[], island: string, uiLanguage: Language): Promise<void> {
  if (!shouldPrefetch(browserConnection())) return;
  const languages = [...new Set([contentLanguage(island, uiLanguage), uiLanguage])];
  for (const ref of refs) {
    try {
      const manifest = await loadManifest(ref);
      await prefetchFiles(ref, selectPackFiles(manifest, languages, pickVoice));
    } catch {
      // best effort: a failed prefetch only means the lesson loads online later
    }
  }
}
```
2. **`LessonPath.tsx`**: props `{ island: CatalogIsland; progress: Record<string, LessonProgress>; nextLessonId: string | undefined; language: Language; onOpen: (lessonId: string) => void }`. For each level: `<section className="flex flex-col gap-3">` with `<h2 className="font-heading text-2xl">{localize(level.title, language)}</h2>` and `<ol className="flex flex-col gap-3">`. Number lessons across the whole island (1, 2, 3 … continuing between levels). Each `<li>`:
   - when it's the next lesson: above the button, `<p className="flex items-center gap-2 text-lg text-primary"><ArtPlaceholder label={t('lesson.nunuLabel')} className="h-10 w-10" /> {t('island.youAreHere')}</p>`;
   - `<Button variant="secondary" className={`w-full justify-start ${isNext ? 'bg-primary-soft' : ''}`} aria-label={t('island.lessonLabel', { title, count: stars })} onClick={() => onOpen(lesson.lessonId)}>` holding `<span>{number}.</span>`, `<span className="flex-1 text-left">{title}</span>`, and `<StarRow stars={stars} max={3} label="" />` (from `../lesson-player/completion`; the button's `aria-label` already says the stars, so pass an empty label). `title = localize(lesson.title, language)`, `stars = progress[lesson.lessonId]?.bestStars ?? 0`.
   - Use the `StarRow` import path above, **not** `../lesson-player` (that would pull the lazy player into the first bundle).
   - Make the stars smaller here: if `StarRow` has no size prop, wrap it in `<span className="[&_span]:text-2xl">`.
3. **`IslandScreen.tsx`**
   - `const { islandId } = useParams(); const catalog = useCatalog(); const { progress } = useLessonProgress();` `uiLanguage` from `i18n.language` as in M2-24.
   - `island = catalog.status === 'ready' ? findIsland(catalog.value, islandId ?? '') : undefined`.
   - While loading: `ScreenFrame` with the top bar only. Unknown or `coming_soon` island (after load) or catalog error: keep the current "not found" view (`island.notFound` + `common.backToMap` button).
   - `next = firstUnfinishedLesson(island, (id) => Boolean(progress[id]?.completedAt)) ?? islandLessons(island)[0]`.
   - Effect when `catalog` is ready and `next` is known: `void prefetchLessons(lessonsToPrefetch(catalog.value, next), island.id, uiLanguage)` (deps: `catalog.status`, `island?.id`, `next?.lessonId`, `uiLanguage`).
   - `ScreenFrame` with `TopBar title={t(`islands.${island.id}`)}` + Back (`navigate(-1)`) + Home (`/map`); content `<ArtImage art={ISLAND_ART[island.id]} alt="" sizes="(min-width: 768px) 288px, 60vw" priority className="mx-auto h-56 w-auto md:h-72" />` then `<LessonPath …/>`; action bar `<Button size="lg" icon="▶" onClick={() => navigate(`/lesson/${next.lessonId}`)}>{t('island.play')}</Button>`.
4. Delete `shared/fixtures/` (`git rm -r`); `git grep -n "fixtures/islands" apps/kids/src` must print nothing.

## Tests to write (don't run; gate M2-TD runs them)
`prefetch-next.test.ts`: `vi.mock('../packs', async (original) => ({ ...(await original()), loadManifest: vi.fn(async () => buildManifest()), prefetchFiles: vi.fn(async () => 1), browserConnection: () => undefined }))`.
| Test file | Test name | Asserts |
|---|---|---|
| `prefetch-next.test.ts` | `prefetches the next lesson and the one after` | `lessonsToPrefetch(buildCatalog(), ref('lang-letters-01'))` ids → `['lang-letters-01', 'lang-letters-02']` |
| | `picks the default voice that will play` | `pickVoice('en', ['voice-jack-us', 'voice-emma-gb'])` → `'voice-emma-gb'`; `pickVoice('vi', [])` → `undefined` |
| | `downloads only the needed files` | `prefetchLessons([ref], 'language', 'vi')` → `prefetchFiles` called with files containing `lesson.json`, `cat.webp`, the Emma `en` file and the Lan `vi` file, and not the Jack file |
| | `skips on a slow connection` | mock `browserConnection` → `{ saveData: true }` → `loadManifest` not called |
| | `a failing manifest doesn't throw` | `loadManifest` rejects → `prefetchLessons` resolves |
| `IslandScreen.test.tsx` | `shows levels and lessons` | (catalog from `buildCatalog()` via stubbed `fetch`; `vi.mock('../progress', …)` with `lang-letters-01` `bestStars: 2, completedAt: '2026-12-01T00:00:00Z'`; mock `./prefetch-next`'s `prefetchLessons` to `vi.fn(async () => undefined)`) heading `Language`, section `Letters`, buttons `Letters A to E, 2 of 3 stars` and `Letters F to J, 0 of 3 stars` (fixture titles) |
| | `you are here is the next lesson` | `You are here` sits just before the second lesson's button |
| | `play opens the next lesson` | click `Play` → route `/lesson/lang-letters-02` (a stub route shows `lesson page`) |
| | `prefetches from the next lesson` | `prefetchLessons` called with refs starting at `lang-letters-02`, island `language` |
| | `coming soon islands send you back` | `/island/science` → `Let's go back and pick an island.` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0 · `pnpm --filter kids size` → passes
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `git grep -n "fixtures/islands" apps/kids/src` → no output

## Out of scope
Real Nunu art, level unlocking (all lessons stay open: no locks for children), sync.

## Report (filled in by the sub-agent)
- **Summary:** Island screen rewritten: level path with per-lesson stars from local progress, "You are here" on the next lesson, one Play button, and background prefetch of the next 2 packs (`prefetch-next.ts`). M1 fixtures deleted.
- **Files changed:** `features/island/IslandScreen.tsx` (rewritten), `features/island/LessonPath.tsx` (new), `features/island/prefetch-next.ts` (new), `features/island/prefetch-next.test.ts` (new), `features/island/IslandScreen.test.tsx` (rewritten), `shared/fixtures/islands.ts` (deleted).
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm --filter kids build` exit 0; `pnpm --filter kids size` 121.58 kB gzipped (limit 150 kB); `pnpm lint` exit 0 (1 pre-existing warning in `features/activities/shared/ItemPicture.tsx`, outside owns); `pnpm format:check` exit 0; `git grep -n "fixtures/islands" apps/kids/src` no output. Tests not run (per run-task rules).
- **Deviations from the card:**
  - Loading frame passes `{null}` as children, because `ScreenFrame` requires `children`.
  - Island title uses `t(islands.<id>)` (same key as the world map) instead of the old `nameKey`.
  - The prefetch effect does not wait for progress to load (card condition followed); on the first render `next` may be the first lesson until progress arrives.
  - `StarRow` renders a `<p>` inside the lesson `<Button>` as the card specifies; this is invalid phrasing content and may warn in dev.
- **Notes for the next agent:** No new i18n keys were needed (all used keys exist in en.json; vi.json was not touched). The `not found` view also covers catalog errors and coming-soon islands, as the card asks.
