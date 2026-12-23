---
category: delivery
title: "M11-02 Tiếng Việt path and 24 lessons"
status: todo
updated: 2026-12-23
related:
  - 03-content/grade-1-outline.md
  - 08-delivery/roadmap-tasks.md
id: M11-02
milestone: M11
feature: M11-FB
type: build
wave: 2
depends_on: [M11-01]
model: main
owns: [content/, packages/lesson-schema/, apps/kids/src/features/island/, apps/kids/src/features/next-lesson/]
---

# M11-02 Tiếng Việt path and 24 lessons

## Goal
Language Island has two paths, "English" and "Tiếng Việt", each with its own next lesson.

## Work
- Levels can name the language they teach; content of a Tiếng Việt level is always Vietnamese (shown, spoken and downloaded).
- The island shows one path at a time with a clear switch; the next lesson stays in the same path. The API stores and publishes the new field.
- 24 lessons, new `GDPT-V1-*` codes.

## Pass when
Path, next lesson, download and API changes are tested; `ux-review` is clean; every lesson plays to the end; the user has read the Vietnamese.
