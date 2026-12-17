---
category: delivery
title: "M2-06 World map screen: catalog, art and progress stars"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
id: M2-06
milestone: M2
feature: M2-FD
type: build
wave: 4
depends_on: [M2-03, M2-05, M2-23, M2-25]
model: haiku
owns: [apps/kids/src/features/world-map/]
---

# M2-06 World map screen: catalog, art and progress stars

## Goal
The world map shows the real world-map art (M2-23), the islands from the catalog in map order, each island's stars from local progress (M2-05), and coming-soon islands calmly ("Coming soon! 🌱", never locked or grey). It replaces the M1 fixtures on this screen. The map must never block on storage: stars appear when progress is ready. When the catalog can't load (offline on a first visit), it shows a kind message and a "Try again" button.

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/world-map/WorldMapScreen.tsx` | Rewritten |
| `apps/kids/src/features/world-map/island-stars.ts` | `islandStars` (pure) |
| `apps/kids/src/features/world-map/WorldMapScreen.test.tsx` | Rewritten tests |

## Steps
1. **`island-stars.ts`**
```ts
import { type CatalogIsland, islandLessons } from '@dreamylearn/lesson-schema';

import type { LessonProgress } from '../progress';

export function islandStars(island: CatalogIsland, progress: Record<string, LessonProgress>): number {
  return islandLessons(island).reduce((sum, lesson) => sum + (progress[lesson.lessonId]?.bestStars ?? 0), 0);
}
```
2. **`WorldMapScreen.tsx`**
   - Data: `const catalog = useCatalog();` (from `../packs`), `const { progress } = useLessonProgress();` (from `../progress`).
   - `ScreenFrame` with `topBar={<TopBar title={t('map.title')} />}` (no action bar: the islands are the choices).
   - Map art first: `<ArtImage art={WORLD_MAP_ART} alt={t('map.artLabel')} sizes="(min-width: 1200px) 1136px, 100vw" priority className="h-auto w-full rounded-[var(--radius-card)]" />` (from `../../shared/ui/ArtImage` and `../../shared/ui/art`).
   - `catalog.status === 'error'`: `<p className="text-center text-xl">{t('map.loadError')}</p>` and `<div className="flex justify-center"><Button variant="secondary" icon="↻" onClick={catalog.reload}>{t('common.retry')}</Button></div>`.
   - `'loading'`: render nothing below the art (it loads from cache or a tiny file).
   - `'ready'`: the existing list markup (`<ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">`), one `<li>` per `catalog.value.islands` entry, keyed by id:
     - `name = t(`islands.${island.id}`)`, `art = <ArtImage art={ISLAND_ART[island.id]} alt="" sizes="64px" className="h-16 w-12 rounded object-cover" />`
     - `status === 'live'` → `<IslandCard island={island.id} name={name} art={art} stars={stars} starsLabel={t('map.stars', { count: stars })} onOpen={() => navigate(`/island/${island.id}`)} />` with `stars = islandStars(island, progress)`
     - otherwise → `<IslandCard island={island.id} name={name} art={art} comingSoon comingSoonLabel={t('map.comingSoon')} />`
   - Remove the `FIXTURE_ISLANDS` and `ArtPlaceholder` imports from this screen.

## Tests to write (don't run; gate M2-TD runs them)
Import `'../../shared/i18n/i18n'` first. `vi.mock('../progress', () => ({ useLessonProgress: () => ({ ready: true, progress: { 'lang-letters-01': { childId: 'local-child', lessonId: 'lang-letters-01', bestStars: 2, attempts: 1 } } }) }))`. Stub `fetch` to answer `/packs/catalog.json` with `buildCatalog()` (from `@dreamylearn/lesson-schema/testing`). Render with `createMemoryRouter([{ path: '/map', element: <WorldMapScreen /> }, { path: '/island/:islandId', element: <p>island page</p> }], { initialEntries: ['/map'] })`.
| Test name | Asserts |
|---|---|
| `shows the map art` | `getByRole('img', { name: 'Map of the islands' })` |
| `lists the islands in catalog order` | after load, the island names in DOM order are `Language, Math, Science, Logic, Stories` |
| `shows stars from local progress` | `findByRole('button', { name: 'Language, 2 stars' })`; Math → `Math, 0 stars` |
| `coming soon is calm` | `getAllByText('Coming soon!')` length 3; no button named `Science` |
| `opens an island` | click `Language, 2 stars` → `island page` |
| `offers a retry when the catalog fails` | first fetch 500 → `We couldn't open the map. Let's try again.`; second fetch OK; click `Try again` → the Language card appears |
| `speaks Vietnamese` | `await i18n.changeLanguage('vi')` before rendering → `findByRole('button', { name: 'Ngôn ngữ, 2 ngôi sao' })` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0, and `dist/assets/` has a **separate** chunk containing Dexie (`db-*.js`), not in `entry-*.js` / `index-*.js`
- `pnpm --filter kids size` → passes
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Tappable hotspots on the map art (cards are the accessible way in), Nunu "you are here" on the map (M2-07 does it on the island), child profiles.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
