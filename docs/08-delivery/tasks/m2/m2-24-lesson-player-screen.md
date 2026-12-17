---
category: delivery
title: "M2-24 Lesson player screen: activity flow, feedback, completion"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/ux-ui-guidelines.md
  - 04-architecture/overview.md
id: M2-24
milestone: M2
feature: M2-FC
type: build
wave: 4
depends_on: [M2-03, M2-04, M2-05, M2-08, M2-09, M2-10, M2-11, M2-12, M2-13, M2-14, M2-25]
model: haiku
owns: [apps/kids/src/features/lesson-player/LessonPlayerScreen.tsx, apps/kids/src/features/lesson-player/LessonPlayerScreen.test.tsx, apps/kids/src/features/lesson-player/LessonRun.tsx, apps/kids/src/features/lesson-player/FeedbackPanel.tsx, apps/kids/src/features/lesson-player/load-lesson.ts, apps/kids/src/features/lesson-player/index.ts, apps/kids/src/features/activities/registry.ts, apps/kids/src/features/activities/registry.test.ts, apps/kids/src/features/lesson/, apps/kids/src/app/routes.tsx, apps/kids/vite.config.ts, apps/kids/.size-limit.json]
---

# M2-24 Lesson player screen: activity flow, feedback, completion

## Goal
The real lesson screen at `/lesson/:lessonId`, replacing the M1 prototype (`features/lesson/`). It loads the lesson from the catalog and pack (M2-03, M2-25), runs the session (M2-08) through the five templates (M2-09…M2-13), gives kind feedback with a hint after the 2nd try, plays prompt audio when there is some (M2-04), saves progress locally (M2-05) **without ever waiting on it**, and ends with the completion view (M2-14). It is **lazy-loaded**, so it stays out of the initial bundle.

## Files
| File | Purpose |
|---|---|
| `features/activities/registry.ts` + `.test.ts` | All five templates by type |
| `features/lesson-player/load-lesson.ts` | `loadLessonById` |
| `features/lesson-player/LessonPlayerScreen.tsx` | Route component: loading / error / run |
| `features/lesson-player/LessonRun.tsx` | One lesson run: prompt, view, feedback, actions, completion |
| `features/lesson-player/FeedbackPanel.tsx` | Feedback text + hint |
| `features/lesson-player/LessonPlayerScreen.test.tsx` | Tests |
| `features/lesson-player/index.ts` | `export { LessonPlayerScreen } from './LessonPlayerScreen';` |
| `features/lesson/` | **Delete** (M1 prototype + its test) |
| `app/routes.tsx` | Lazy lesson route |
| `apps/kids/vite.config.ts`, `apps/kids/.size-limit.json` | Name the entry chunk so the budget measures only it |

`features/…` and `app/…` are under `apps/kids/src/`. All strings exist in the locale files (`lesson.*`, `common.backToMap`, `nav.*`); don't edit them.

## Steps
1. **`registry.ts`**
```ts
import type { ActivityType } from '@dreamylearn/lesson-schema';

import type { RegisteredTemplate } from '../lesson-player/template';
import { countObjectsTemplate } from './count-objects';
import { dragMatchTemplate } from './drag-match';
import { listenAndPickTemplate } from './listen-and-pick';
import { sequenceTemplate } from './sequence';
import { tapChoiceTemplate } from './tap-choice';

export const ACTIVITY_TEMPLATES: Record<ActivityType, RegisteredTemplate> = {
  'listen-and-pick': listenAndPickTemplate,
  'tap-choice': tapChoiceTemplate,
  'drag-match': dragMatchTemplate,
  'count-objects': countObjectsTemplate,
  sequence: sequenceTemplate,
};

export function getTemplate(type: string): RegisteredTemplate | undefined {
  return (ACTIVITY_TEMPLATES as Record<string, RegisteredTemplate | undefined>)[type];
}
```
2. **`load-lesson.ts`**
```ts
import { findLesson, type LessonPack, type LessonRef } from '@dreamylearn/lesson-schema';

import { loadCatalog, loadLessonPack } from '../packs';

export type LoadedLesson = { lessonRef: LessonRef; pack: LessonPack };

export async function loadLessonById(lessonId: string): Promise<LoadedLesson> {
  const location = findLesson(await loadCatalog(), lessonId);
  if (!location) throw new Error(`unknown lesson ${lessonId}`);
  return { lessonRef: location.lesson, pack: await loadLessonPack(location.lesson) };
}
```
3. **`LessonPlayerScreen.tsx`**: `const { lessonId } = useParams(); const lesson = useLoad(lessonId ?? null, loadLessonById);` (from `../packs`). The top bar in every state: `<TopBar backLabel={t('nav.back')} onBack={() => navigate(-1)} homeLabel={t('nav.home')} onHome={() => navigate('/map')} />`.
   - `loading`: `<ScreenFrame topBar={…}><p role="status" className="text-center text-xl text-ink-soft">{t('lesson.loading')}</p></ScreenFrame>`
   - `error`: `<p className="text-center text-xl">{t('lesson.loadError')}</p>` and action bar `<Button size="lg" icon="←" onClick={() => navigate('/map')}>{t('common.backToMap')}</Button>`
   - `ready`: `<LessonRun key={lesson.value.lessonRef.lessonId} {...lesson.value} onExit={() => navigate(`/island/${lesson.value.pack.island}`)} />`
4. **`LessonRun.tsx`**: props `LoadedLesson & { onExit: () => void }`.
```tsx
const { t, i18n } = useTranslation();
const uiLanguage: Language = i18n.language === 'vi' ? 'vi' : 'en';
const content = contentLanguage(pack.island, uiLanguage); // from '../audio'
const assetUrl = useCallback((file: string) => packFileUrl(lessonRef, file), [lessonRef]);
const audio = useAudio(assetUrl);
const session = useMemo(
  () => createSession(pack.activities, (index) => {
    const activity = pack.activities[index];
    return activity ? (getTemplate(activity.type)?.emptyAnswer(activity) ?? null) : null;
  }),
  [pack],
);
const [state, dispatch] = useReducer(session.reduce, session.initial);
const activity = pack.activities[state.activityIndex];
const template = activity ? getTemplate(activity.type) : undefined;
```
   Effects (progress calls are fire-and-forget: `.catch(() => undefined)`, never awaited by the UI):
   - on mount: `recordEvent({ lessonId: pack.lessonId, lessonVersion: lessonRef.version, type: 'started', payload: {} })`.
   - when `activity` exists but `template` is missing: `dispatch({ type: 'skip' })`.
   - when the activity changes (`activity?.id`): `void audio.play(activity.promptAudio, uiLanguage)` (prompts follow the UI language).
   - when `state.finished` becomes true (guard with a ref so it runs once): `recordCompletion({ lessonId: pack.lessonId, lessonVersion: lessonRef.version, stars: score.stars })`, where `const score = useMemo(() => scoreLesson(state.outcomes, pack.rewards), [state.outcomes, pack.rewards])`.
   Handlers:
   - `check()`: `const correct = template.isCorrect(activity, state.answer); dispatch({ type: 'check', correct }); recordEvent({ …, activityId: activity.id, type: 'answered', payload: { correct, attempt: state.attempts + 1 } })`.
   Render when **finished**: `<ScreenFrame topBar={<TopBar homeLabel={t('nav.home')} onHome={() => navigate('/map')} />} actionBar={<CompletionAction onContinue={onExit} />}><CompletionView stars={score.stars} maxStars={pack.rewards.stars} /></ScreenFrame>` (`useNavigate` inside `LessonRun` too).
   Render while **playing** (`activity && template`):
   - `topBar`: Back + Home as in step 3, plus `end={<p className="text-xl text-ink-soft">{t('lesson.progress', { current: state.activityIndex + 1, total: pack.activities.length })}</p>}`.
   - Content: `<div className="flex flex-col items-center gap-4">` with `<ArtPlaceholder label={…} className="h-24 w-24" />` (label `lesson.nunuHappy` when `correct`, `lesson.nunuThinking` when `retry`, else `lesson.nunuLabel`), `<h2 className="text-center font-heading text-[length:var(--text-prompt)]">{localize(activity.prompt, uiLanguage)}</h2>`, and, only when `activity.promptAudio?.[uiLanguage]` has at least one file, `<Button variant="secondary" icon="🔊" onClick={() => void audio.play(activity.promptAudio, uiLanguage)}>{t('lesson.listen')}</Button>`.
   - Then `<template.View activity={activity} answer={state.answer} onAnswerChange={(answer) => dispatch({ type: 'answer', answer })} result={state.result} contentLanguage={content} uiLanguage={uiLanguage} assetUrl={assetUrl} playAudio={audio.play} />` and `<FeedbackPanel result={state.result} feedback={activity.feedback} hint={showHint(state) ? activity.hint : undefined} language={uiLanguage} />`.
   - `actionBar`: when `state.result === 'correct'` → `<Button size="lg" icon="→" onClick={() => dispatch({ type: 'next' })}>{t('lesson.next')}</Button>`; otherwise `<Button size="lg" icon="✓" disabled={state.result === 'retry' || !template.isComplete(activity, state.answer)} onClick={check}>{t('lesson.check')}</Button>`.
5. **`FeedbackPanel.tsx`**: props `{ result: CheckResult; feedback: { correct: LocalizedText; retry: LocalizedText }; hint?: LocalizedText; language: Language }`. `result === 'none'` → `null`. Otherwise `<div role="status" className={`flex flex-col gap-2 rounded-[var(--radius-card)] p-4 text-center text-xl text-ink ${result === 'correct' ? 'bg-success-soft' : 'bg-retry-soft'}`}>` with `<p>{localize(result === 'correct' ? feedback.correct : feedback.retry, language)}</p>` and, when `hint`, `<p><span className="font-heading">{t('lesson.hint')}:</span> {localize(hint, language)}</p>`.
6. **`routes.tsx`**: remove the `LessonScreen` import; the lesson route becomes
```ts
{
  path: '/lesson/:lessonId',
  lazy: async () => {
    const { LessonPlayerScreen } = await import('../features/lesson-player');
    return { Component: LessonPlayerScreen };
  },
},
```
7. Delete `features/lesson/` (`git rm -r`). `shared/fixtures/islands.ts` stays until M2-07.
8. **Entry chunk name**: in `vite.config.ts` add `build: { rollupOptions: { output: { entryFileNames: 'assets/entry-[hash].js' } } }`, and in `.size-limit.json` change `path` to `"dist/assets/entry-*.js"` (lazy chunks are also called `index-…`, so the old glob would count them too).

## Tests to write (don't run; gate M2-TC runs them)
`registry.test.ts`: `every activity type has its template` → for each of the five type names, `getTemplate(type)?.type === type`; `getTemplate('dance')` → `undefined`.

`LessonPlayerScreen.test.tsx`: import `'../../shared/i18n/i18n'` first. `vi.mock('../progress', () => ({ recordEvent: vi.fn(async () => ({})), recordCompletion: vi.fn(async () => ({})) }))`. Stub `fetch` (`vi.stubGlobal`) to answer `/packs/catalog.json` with `buildCatalog()` and `/packs/lang-letters-01/v1/lesson.json` with `buildLessonPack({ lessonId: 'lang-letters-01', activities: [SAMPLE_ACTIVITIES['tap-choice'], { ...SAMPLE_ACTIVITIES['count-objects'], hint: { en: 'Count slowly' } }] })`; anything else → 404. Render `createMemoryRouter([{ path: '/lesson/:lessonId', element: <LessonPlayerScreen /> }, { path: '/island/:islandId', element: <p>island page</p> }, { path: '/map', element: <p>map page</p> }], { initialEntries: ['/lesson/lang-letters-01'] })`.
| Test name | Asserts |
|---|---|
| `loads the lesson` | `Getting your lesson ready…` first, then heading `Which one is B?` and text `1 of 2` |
| `unknown lesson shows a calm way back` | start at `/lesson/nope` → `We couldn't open this lesson…`; click `Back to the map` → `map page` |
| `check waits for an answer` | `Check` disabled; click `B` → enabled |
| `kind retry, then next` | click `A`, `Check` → `getByRole('status')` has the sample retry text `Try again` and `Check` is disabled; click `B`, `Check` → status `Great job!` and a `Next` button |
| `hint after the second wrong try` | on the count activity: pick `2`, Check, pick `4`, Check → `Hint: Count slowly` |
| `finishes with stars and saves progress` | answer both correctly first try → `You did it!` and `3 of 3 stars`; `recordCompletion` called with `{ lessonId: 'lang-letters-01', lessonVersion: 1, stars: 3 }` |
| `goes back to the island` | after finishing, click `Back to the island` → `island page` |
| `speaks Vietnamese` | `await i18n.changeLanguage('vi')` before rendering → heading `Đâu là chữ B?` |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build` → exit 0; `dist/assets/` has one `entry-*.js` and a separate chunk for the lesson player
- `pnpm --filter kids size` → passes
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `git grep -n "features/lesson/" apps/kids/src` → no output

## Out of scope
Map and island screens (M2-06, M2-07), real Nunu art, sounds, sync (M3).

## Report (filled in by the sub-agent)
- **Summary:** Built the real lesson player at /lesson/:lessonId: activity registry (five templates), load-lesson, LessonPlayerScreen (loading/error/run), LessonRun (session, feedback, hint after the 2nd try, prompt audio, fire-and-forget progress events and completion), FeedbackPanel. The route is lazy-loaded; the M1 features/lesson prototype is removed; the entry chunk is named entry-[hash].js so the size budget measures only it.
- **Files changed:** apps/kids/src/features/activities/registry.ts (+ registry.test.ts); apps/kids/src/features/lesson-player/LessonPlayerScreen.tsx, LessonRun.tsx, FeedbackPanel.tsx, load-lesson.ts, index.ts, LessonPlayerScreen.test.tsx; apps/kids/src/app/routes.tsx; apps/kids/vite.config.ts; apps/kids/.size-limit.json; deleted apps/kids/src/features/lesson/ (git rm).
- **Static checks + results:**
  - pnpm --filter kids typecheck: exit 0
  - pnpm --filter kids build: exit 0; dist/assets has entry-*.js (388.78 kB raw, 123.51 kB gzip) and a separate lesson-player-*.js chunk
  - pnpm --filter kids size: pass (122.03 kB gzipped of the 150 kB limit)
  - pnpm lint: exit 0 (one pre-existing warning in activities/shared/ItemPicture.tsx, not owned)
  - pnpm format:check: exit 0
  - git grep "features/lesson/" apps/kids/src: no output
- **Deviations from the card:**
  - Tests were not run (per run-task). The test file follows the card's names, with one change: the hint test goes through the tap-choice activity first, because the count activity is second in the lesson.
  - useAudio result is destructured (play) so the prompt-audio effect has exact deps; behavior is unchanged.
  - Import order in LessonRun.tsx and formatting fixed with eslint --fix and prettier, on owned files only.
- **Notes for the next agent:** The M2-TC test gate still needs to run LessonPlayerScreen.test.tsx and registry.test.ts. The started event fires once per mount (StrictMode in dev may fire it twice). Prompt audio replays when the UI language changes.
