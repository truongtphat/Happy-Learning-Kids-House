---
category: delivery
title: "M2-09 Activity: listen-and-pick"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/lesson-pack-format.md
  - 03-content/audio-and-voices.md
id: M2-09
milestone: M2
feature: M2-FC
type: build
wave: 3
depends_on: [M2-08, M2-28]
model: haiku
owns: [apps/kids/src/features/activities/listen-and-pick/]
---

# M2-09 Activity: listen-and-pick

## Goal
The `listen-and-pick` template: the child hears a letter, word or number and taps the matching tile. The target audio plays once when the activity starts and again on a **Listen** button. When no audio can play (no file for this language, a load error, or the browser blocks it), the **caption** ("You hear: B") appears instead, so the activity always works and nothing depends on sound alone (AGENTS.md audio rule, UX §7). Same contract and answer type as `tap-choice` (M2-10): read that card's code shape, but don't import from its folder (each template stands alone; shared code lives in `activities/shared/`).

## Files
| File | Purpose |
|---|---|
| `apps/kids/src/features/activities/listen-and-pick/ListenAndPickView.tsx` | Listen button, caption, `ChoiceGrid` |
| `apps/kids/src/features/activities/listen-and-pick/listen-and-pick-template.ts` | The template object |
| `apps/kids/src/features/activities/listen-and-pick/listen-and-pick.test.tsx` | Tests |
| `apps/kids/src/features/activities/listen-and-pick/index.ts` | Export `listenAndPickTemplate` |

## Steps
1. **`ListenAndPickView.tsx`**: props `ActivityViewProps<ListenAndPickActivity, string | null>`.
   - `const hasAudio = Object.keys(activity.targetAudio[contentLanguage] ?? {}).length > 0;`
   - State `audioPlayed: boolean | null` (null = not tried yet). Effect on `[activity, contentLanguage, playAudio]`: set `null`, then `playAudio(activity.targetAudio, contentLanguage).then(setAudioPlayed)`; ignore the result after cleanup (an `active` flag).
   - Layout: `<div className="flex flex-col items-center gap-4">` with
     - when `hasAudio`: `<Button variant="secondary" icon="🔊" onClick={() => playAudio(activity.targetAudio, contentLanguage).then(setAudioPlayed)}>{t('lesson.listen')}</Button>`;
     - when `audioPlayed === false`: `<p className="font-heading text-2xl">{t('activities.caption', { text: localize(activity.targetCaption, contentLanguage) })}</p>`;
     - then `<ChoiceGrid …/>` exactly as in `TapChoiceView` (selected = `answer`, `onSelect = onAnswerChange`, language `contentLanguage`, state labels `lesson.correct` / `lesson.tryAgain`).
   - `Button` from `@dreamylearn/ui`; `localize` from `../../../shared/i18n/localize`.
2. **`listen-and-pick-template.ts`**: `registerTemplate<ListenAndPickActivity, string | null>({ type: 'listen-and-pick', emptyAnswer: () => null, isComplete: (_a, answer) => answer !== null, isCorrect: (activity, answer) => activity.choices.some((choice) => choice.id === answer && choice.correct === true), View: ListenAndPickView })`.

## Tests to write (don't run; gate M2-TC runs them)
Import `'../../../shared/i18n/i18n'` first. Base activity: `SAMPLE_ACTIVITIES['listen-and-pick']` (target audio `en: { 'voice-emma-gb': 'cat.webm' }`, caption `cat`, correct choice `c2` "Cat"). Render the view directly with `contentLanguage="en"`, `uiLanguage="en"`, `assetUrl={(f) => f}`, a `vi.fn()` `onAnswerChange`; use `await screen.findBy…` for text that appears after the promise.
| Test name | Asserts |
|---|---|
| `plays the target audio on start` | `playAudio = vi.fn(async () => true)` → called once with `(activity.targetAudio, 'en')`; no caption text |
| `shows the caption when audio can't play` | `playAudio` resolves `false` → `await findByText('You hear: cat')` |
| `listen plays again` | click `Listen` → `playAudio` called twice in total |
| `no listen button without audio for the language` | activity with `targetAudio: {}` → no `Listen` button; caption shown |
| `captions use the content language` | `contentLanguage="vi"`, `uiLanguage="vi"`, audio false, after `i18n.changeLanguage('vi')` → `Con nghe: con mèo` (the sample caption's `vi`) |
| `tapping a tile answers` | click `Cat` → `onAnswerChange('c2')` |
| `checks the answer` | `isCorrect(activity, 'c2')` true, `'c1'` false; `isComplete(activity, null)` false |

## Static checks (all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Registering the template (M2-24), the prompt audio (player), voice settings (M3).

## Report (filled in by the sub-agent)
- **Summary:** Built the `listen-and-pick` activity: `ListenAndPickView` (Listen button, caption fallback, `ChoiceGrid`), the template object registered via `registerTemplate`, and the `index.ts` export. Tests written, not run.
- **Files changed:** `apps/kids/src/features/activities/listen-and-pick/` (`ListenAndPickView.tsx`, `listen-and-pick-template.ts`, `listen-and-pick.test.tsx`, `index.ts`).
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing warning in `shared/ItemPicture.tsx`, not owned by this card); `pnpm format:check` exit 0.
- **Deviations from the card:** `tap-choice` (M2-10) is not on `milestone/m2` yet, so the view follows the card's described shape directly and imports only from `shared/`. The view keeps the playback outcome keyed to its activity and language instead of calling `setState(null)` in the effect body, which the `react-hooks/set-state-in-effect` lint rule rejects. The rendered behavior is the same.
- **Notes for the next agent:** The `listen-and-pick` tests depend on `SAMPLE_ACTIVITIES` and the EN/VI strings already present. Run the M2-TC gate to execute them.
