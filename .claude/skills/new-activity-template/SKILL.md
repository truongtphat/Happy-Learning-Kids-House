---
name: new-activity-template
description: Add a new lesson activity type (schema, player view, template registration, tests). Use only when the existing nine templates cannot express a lesson; also when changing how an activity template is built.
---

# New activity template

AGENTS.md: add a template only when the existing ones (list: `packages/lesson-schema/src/activities/index.ts`) cannot express the lesson; propose it in the decision log first.

Steps (copy the closest format). After steps 1 and 2 run `pnpm typecheck`: it names every list that still misses the new type.
1. **Definition** in `packages/lesson-schema/src/activities/<type>/`: `schema.ts` on the shared base (`activities/base.ts`), `answer.ts` (`emptyAnswer`, `isComplete`, `isCorrect`, which also gets the language of the question; `choice-answer.ts` if one tile is the answer), `index.ts` with `defineFormat` and the rules between fields (`checks.ts` has the common ones), `authoring.ts` (new activity, texts, pictures, spoken fields, sample). Add the format to `ACTIVITY_FORMATS` in `activities/index.ts` and to `ACTIVITY_AUTHORING` in `authoring.ts`; export its types from `src/index.ts`. Good and bad examples in `src/testing/lessons/<type>.json` (a test asks for them). `pnpm --filter @dreamylearn/lesson-schema build`. The same fields in `LessonFormat.cs` and the rules in `ActivityRules.cs` (`api/…/Features/Lessons/Checks/`): the server's tests read the same examples.
2. **View** in `apps/kids/src/features/activities/<type>/`: `<Type>View.tsx` implementing `ActivityViewProps` from `features/lesson-player/template.ts`; reuse `ItemPicture` and `ChoiceGrid` from `activities/shared/`. Targets ≥ 56 px, `motion-reduce:` on any animation, picture + label + audio (`ux-review` skill). `<type>-template.ts` joins the format, Nunu's pose and `loadView`; register it in `activities/registry.ts`. Never import a view elsewhere: it is loaded with the lesson.
3. **Studio and tests**: the form in `apps/admin/src/features/editor/activity-forms.ts` with its labels; for the choice of formats its picture in `format-pictures.tsx`, its plain name (`editor.activityTypes`) and one sentence (`editor.formats.about`); tested with `editor/testing/render-form.tsx`. The right answer in `apps/kids/e2e/solve.ts`, and a wrong one in `e2e/formats.spec.ts`, which plays every good example on eight screen sizes, in both languages, with the keyboard.
4. **Strings** in `en.json` + `vi.json` (`i18n-check` skill). **Tests**: view behavior plus the answer logic; keyboard and touch if it is draggable.
5. **Mistakes seen in M2:** state set synchronously inside an effect (lint rejects it: derive it instead); exact-name test queries break when a tile adds a state label (match with a regex); a feature importing the lazy player pulls it into the first bundle (`perf-budget` skill).
