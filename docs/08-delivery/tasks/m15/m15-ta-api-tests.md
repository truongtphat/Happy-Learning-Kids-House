---
category: delivery
title: "M15-TA Gate: scenes API"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-TA
milestone: M15
feature: M15-FA
type: test
wave: 4
depends_on: [M15-02, M15-05]
model: main
owns: [api/tests/]
---

# M15-TA Gate: scenes API

## Goal
Prove the API before the editor depends on it.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test --solution api/DreamyLearn.slnx` (needs Docker) | all pass |
| 2 | Import into an empty database and into a copy from the end of M14 | two scenes, right islands; nothing else changed |
| 3 | Publish a lesson after the import | the catalog still has both scenes |
| 4 | The published files opened by `loadScene` in a test | valid |
| 5 | `pnpm api:generate`, then `git status` | no change |
| 6 | `pnpm test` | all pass |

## Report
ALL PASS, 2026-12-25.

| # | Result |
|---|---|
| 1 | 677 of 677 |
| 2 | Empty database and a copy made with the code of M14 (`f90bd9c`): forest on language, sea on math, no lesson with its own scene. In the copy only `media_asset` (5 new pictures), `scene` and `scene_version` changed, beside the new column. A second import adds nothing |
| 3 | A lesson published through the API after the import: the catalog has both scenes |
| 4 | `loadScene` opens both published scenes, and all their pictures are there (a test for this run only) |
| 5 | No change |
| 6 | All pass: kids 761, content 564, Studio 323, lesson-schema 306, others 98 |

Found and fixed: `ScenePreview.test.tsx` (M15-03) failed about once in five runs. It looked for the first layout message a moment before React sends it; now it waits for it. The app was right. 12 runs in a row pass.
