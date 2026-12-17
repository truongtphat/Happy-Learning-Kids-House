---
name: new-activity-template
description: Add a new lesson activity type (schema, player view, template registration, tests). Use only when the existing five templates cannot express a lesson; also when changing how an activity template is built.
---

# New activity template

AGENTS.md: add a template only when the five existing ones (`listen-and-pick`, `tap-choice`, `drag-match`, `count-objects`, `sequence`) cannot express the lesson; propose it in the decision log first.

Steps (the five M2 cards all followed this shape; copy the closest one under `apps/kids/src/features/activities/`):
1. **Schema** in `packages/lesson-schema/src/activities/<type>.ts` on the shared base (`activities/base.ts`), add it to the `activitySchema` union and to `SAMPLE_ACTIVITIES` in `testing/build-lesson-pack.ts`; add per-type checks in `lesson-pack.ts`. Rebuild with `pnpm --filter @dreamylearn/lesson-schema build`.
2. **View** `<Type>View.tsx` implementing `ActivityViewProps` from `features/lesson-player/template.ts`; reuse `ItemPicture` and `ChoiceGrid` from `activities/shared/`. Targets ≥ 56 px, `motion-reduce:` on any animation, picture + label + audio (`ux-review` skill).
3. **Template** `<type>-template.ts` (`emptyAnswer`, `isComplete`, `isCorrect`) exported through the folder `index.ts`, and registered in `activities/registry.ts` (its type is `Record<ActivityType, …>`, so the compiler lists what is missing).
4. **Strings** in `en.json` + `vi.json` (`i18n-check` skill). **Tests**: view behavior plus the answer logic; keyboard and touch if it is draggable.
5. **Mistakes seen in M2:** state set synchronously inside an effect (lint rejects it: derive it instead); exact-name test queries break when a tile adds a state label (match with a regex); a feature importing the lazy player pulls it into the first bundle (`perf-budget` skill).
