---
category: delivery
title: "M11-01 Math for grade 1"
status: done
updated: 2026-12-23
related:
  - 03-content/grade-1-outline.md
  - 08-delivery/roadmap-tasks.md
id: M11-01
milestone: M11
feature: M11-FA
type: build
wave: 1
depends_on: [M10-09]
model: main
owns: [content/seed/, content/catalog.json, content/src/figures.ts, content/scripts/draw-figures.ts]
---

# M11-01 Math for grade 1

## Goal
The 21 math lessons of the [outline](../../../03-content/grade-1-outline.md), playable in EN and VI.

## Work
- `draw-figures`: pictures from their file name (shapes, solids, positions, blocks, pencils, ruler, clock, plate).
- Lessons, catalog, 13 new curriculum codes (doc, EN and VI texts for parents).
- `seed-rules.test.ts`: checks the content rules a computer can check, for every lesson.

## Pass when
Content tests and validation pass; every new lesson plays to the end in EN and VI on five screen sizes; the user has read the Vietnamese.

## Report
Built 2026-12-23: 21 lessons (104 activities), 71 drawn pictures, 13 codes. Every activity was also looked at on a phone size.
- Found by looking, fixed: "100" broke into two lines in a row of five; ruler numbers and blocks were too small. Pictures are now larger in all lessons where there is room.
- Found by the new rules test, fixed: in `lang-words-02` and `lang-words-05` the correct answer was always first.
- The lesson browser test now also fails when a picture does not show, and its lessons may run at the same time (`--workers=3` on this computer; more is not faster and causes time-outs).
- Vietnamese texts read and approved by the user, 2026-12-23.
