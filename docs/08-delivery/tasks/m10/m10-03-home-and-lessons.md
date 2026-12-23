---
category: delivery
title: "M10-03 Home and lesson list"
status: todo
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M10-03
milestone: M10
feature: M10-FB
type: build
wave: 2
depends_on: [M10-01, M10-02]
model: main
owns: [apps/admin/src/features/dashboard/, apps/admin/src/features/lessons/]
---

# M10-03 Home and lesson list

## Goal
The Studio opens on what needs doing, and any lesson is found in seconds. Today Home says "No lessons yet" although there are 26.

## Changes
| Part | Change |
|---|---|
| Home | "Waiting for your review": lessons in review, only for reviewers and admins, never one's own. "Drafts to finish": the signed-in person's drafts. "Live lessons by island": live of total |
| Lesson list | Search in EN and VI titles, ignoring case and Vietnamese accents; status filter with counts; grouped by island and level; both titles shown; one action per row (Continue, Review or Open) |
| Address | Search and filter are kept in the address, so Back returns to the same list |
| Opening a lesson | Goes straight to the latest version. The version list stays reachable from the editor |

## Rules
- Filtering is a pure function over the loaded list (at most 200 lessons); no new API call.

## Tests to write
| Test file | Asserts |
|---|---|
| `home-tasks.test.ts` | own lesson in review is not offered; an author sees no review list; counts by island |
| `filter-lessons.test.ts` | EN, VI and accent-free search; status counts; empty result |
| screen tests | loading, error, nothing waiting, no match with Clear filters |

## Static checks
- `pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0

## Report
