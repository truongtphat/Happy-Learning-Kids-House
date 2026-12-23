---
category: delivery
title: "M11-02 Tiếng Việt path and 24 lessons"
status: done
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

## Report
Built 2026-12-23: 24 lessons, six `GDPT-V1-*` codes.
- `contentLanguage` on levels (catalog, database, API) and lessons; the validator checks that both agree. Levels with the same value form a path (`islandPaths`); next lesson, download and the way back stay in it. Without a choice the island opens the path played last.
- Reading lessons needed larger words: answers now have three text sizes (`labelSize`), and the lesson browser test fails when a word breaks in the middle.
- New levels must stay at the end of an island: the importer recognises a level by its position.
- Vietnamese texts read and approved by the user, 2026-12-23.
