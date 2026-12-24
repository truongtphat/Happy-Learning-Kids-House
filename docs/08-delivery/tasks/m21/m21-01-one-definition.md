---
category: delivery
title: "M21-01 One definition per format"
status: in-progress
updated: 2026-12-24
related:
  - 08-delivery/m21-plan.md
  - 08-delivery/roadmap-tasks.md
id: M21-01
milestone: M21
feature: M21-FA
type: build
wave: 2
depends_on: [M21-00]
model: main
owns: [packages/lesson-schema/, apps/kids/src/, apps/admin/src/, content/src/, apps/kids/e2e/]
---

# M21-01 One definition per format

## Goal
Everything about a format is in one folder. Behavior stays exactly the same (`safe-refactor` skill).

## Files
| File in `packages/lesson-schema/src/activities/<type>/` | Holds |
|---|---|
| `schema.ts` | fields, limits, extra checks (today partly in `lesson-pack.ts`) |
| `answer.ts` | `emptyAnswer`, `isComplete`, `isCorrect` (today in the kids app) |
| `authoring.ts` | see below; second entry `@dreamylearn/lesson-schema/authoring` |

```ts
export type ActivityAuthoring<T extends Activity> = {
  type: T['type'];
  create: (id: string) => T;                       // from activity-defaults.ts
  texts: (activity: T) => TextField[];             // from lesson-checks.ts
  items: (activity: T) => Item[];                  // from art-needs.ts
  mapItems: (activity: T, map: (item: Item) => Item) => T;   // from apply-art.ts
  spoken: readonly { slot: string; field: string }[];        // for the API
  sample: T;                                       // from testing/build-lesson-pack.ts
};
```

| Elsewhere | Change |
|---|---|
| Kids `activities/registry.ts` | per format: answer rules, `pose` (from `nunu-acting.ts`), `loadView` |
| Kids `lesson-player` | loads the views a lesson needs together with the lesson, so no question waits |
| Studio, content tools | use the authoring entry; their `switch` lists go |
| `eslint.config.js` | the kids app may not import `/authoring` |

## Rules
- One type list: the schema's. Every other list is `Record<ActivityType, …>`, so the compiler names what is missing.
- If a view cannot be loaded (app updated meanwhile, old files gone), the lesson shows its normal load error, with a button that starts the app anew.
- The service worker keeps all views, so every format works offline.

## Tests to write
| Test | Asserts |
|---|---|
| `made-up-format.test.ts` | a sixth format defined only in the test passes schema, answer, texts and items without another change |
| `registry.test.ts` (add) | every type has rules, pose and view |
| Examples in `testing/lessons/*.json` | good and bad lessons for each format; M16-02 reads the same files |

## Checks
- Tests of today pass **unchanged**, only imports may change. All 83 packs are the same files as before.
- `pnpm test`, `pnpm --filter kids build`, `size` ≤ 138 KB, `pnpm --filter kids e2e all-lessons`.
- `pnpm lint` · `pnpm format:check` · `pnpm typecheck` → exit 0.

## Technical docs
[Design patterns](../../../04-architecture/design-patterns.md) (one contract for activities), `new-activity-template` skill with the new steps.

## Report
