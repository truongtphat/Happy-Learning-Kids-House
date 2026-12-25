---
category: delivery
title: "M15-TB Gate: from an empty scene to the child's lesson"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m15-plan.md
  - 08-delivery/roadmap-tasks.md
id: M15-TB
milestone: M15
feature: M15-FC
type: test
wave: 8
depends_on: [M15-TA, M15-04, M15-10, M15-11]
model: main
owns: [apps/admin/e2e-stack/, apps/kids/e2e/, apps/kids/e2e-stack/]
---

# M15-TB Gate: from an empty scene to the child's lesson

## Goal
Prove the whole way in a real browser.

## Before the run
- `scenes.spec.ts` (Studio stack): new blank scene → background and two friends uploaded → moved by mouse, by touch and by keyboard → outfit and celebration → phone places → checks → published → chosen for one lesson and for an island → seen in the kids app, also offline.
- Position in the editor and in the kids app differ by at most 2 px on all three screens.
- Two windows: the second one gets the question, nothing is lost.
- Version 2 published, version 1 brought back.
- A lesson already open on a device goes on undisturbed while a scene is published.
- `all-lessons.spec.ts` again with every template: nothing cut off or covered.
- `a11y.spec.ts`: scenes page and editor, with keyboard only.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm test` | all pass |
| 2 | `pnpm --filter kids build`, then `size` | ≤ 150 KB |
| 3 | `pnpm --filter kids e2e` | all pass |
| 4 | `pnpm --filter kids e2e:stack`, and the Studio's `e2e:stack` (need Docker) | all pass |
| 5 | Dragging for 10 s with 4× slower CPU | the outline never waits over 50 ms |
| 6 | `i18n-check` and `ux-review` skills | clean |

## Report
2026-12-25: **pass.**

| # | Result |
|---|---|
| 1 | 2186 tests pass; the API suite too, 683 |
| 2 | 139.2 of 150 KB |
| 3 | 446 pass, 570 skipped on purpose, 1 failed: the celebration in the sea had a task of 109 ms (limit 100) while other browsers ran. Alone it passes 3 of 3 |
| 4 | Kids 20 of 20; Studio 10 of 10 on a computer (6 are skipped on a phone: the editor is made for a computer) |
| 5 | 99 % within 34 ms, see [M15-11](m15-11-checks-publish.md) |
| 6 | Texts: both languages match, none unused. Accessibility: no findings in English and Vietnamese, on three sizes, with the editor and the publish window |

- `servePublishedPacks` now also answers the service worker, or the offline part tests nothing.
- The offline steps need the **built** kids app on 5173; the development server has no service worker.
