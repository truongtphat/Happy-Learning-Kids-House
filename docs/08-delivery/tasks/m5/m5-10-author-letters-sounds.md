---
category: delivery
title: "M5-10 Polish Language lessons: letters and sounds"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-10
milestone: M5
feature: M5-FC
type: build
wave: 3
depends_on: [M5-02]
model: haiku
owns: [content/seed/lang-letters-01/lesson.json, content/seed/lang-letters-02/lesson.json, content/seed/lang-letters-03/lesson.json, content/seed/lang-letters-04/lesson.json, content/seed/lang-letters-05/lesson.json, content/seed/lang-sounds-01/lesson.json, content/seed/lang-sounds-02/lesson.json]
---

# M5-10 Polish Language lessons: letters and sounds

## Goal
Bring these seed lessons up to launch quality against the content rules, without changing how they are solved. Use the `author-lesson` skill for validation.

## Lessons (edit only these files)
- `lang-letters-01`
- `lang-letters-02`
- `lang-letters-03`
- `lang-letters-04`
- `lang-letters-05`
- `lang-sounds-01`
- `lang-sounds-02`

## Rules
Apply these rules to every lesson in this card ([content rules](../../../03-content/mvp-lesson-outline.md#content-rules)). Change only what a rule requires; never change `lessonId`, activity `id`s, choice or pair or item `id`s, which choice is correct, `count`, or the item order of a `sequence` (the e2e solver and progress data depend on them).
1. **Prompts:** English prompt ≤ 12 words, Vietnamese prompt present and natural.
2. **Feedback:** `correct` praises, `retry` is kind. No word like "wrong", "incorrect", "bad", "fail", "sai", "tệ" anywhere.
3. **Hints:** lessons with ≥ 4 activities need ≥ 2 activities with a `hint`; lessons with 3 need ≥ 1. A hint helps (a cue or a method) and never states the answer.
4. **Difficulty order:** inside a lesson, activities with fewer choices or smaller numbers come first.
5. **Answer position:** across the `tap-choice` and `listen-and-pick` activities of a lesson, the correct choice is not always at the same position. Reorder the `choices` array to fix it (ids stay).
6. **Distractors:** plausible, never silly or scary; none equals the correct answer in another form.
7. **Safe text:** no URLs, no `<`, no brand names, no real people.
8. **Vietnamese:** correct diacritics. List in your report every Vietnamese string you are not sure of (lesson id, activity id, text); do not guess silently.

## Extra checks for this batch
- A letter lesson teaches the letters in its title; every `drag-match` pairs a capital with its own small letter; every `sequence` is alphabetical.
- Picture words use Cambridge Starters words where one exists for the letter (the outline lists the chosen word per letter). Do not swap a word unless the outline says so.

## Steps
1. For each lesson, read `content/seed/<id>/lesson.json` and its row in [the outline](../../../03-content/mvp-lesson-outline.md).
2. Check the eight rules above; fix what fails with the smallest edit.
3. Run `pnpm --filter @dreamylearn/content validate` → must print `OK: 26 lessons valid, catalog valid`.
4. Run `pnpm exec prettier --write content/seed` for the files you changed.
5. In your report, add one row per change: lesson id, activity id, rule number, before → after. Add the Vietnamese strings you are unsure of.

## Tests to write
None. Gate M5-TB runs the content tests; the e2e solver reads these files.

## Static checks (run these, all must pass)
- `pnpm --filter @dreamylearn/content validate` → `OK: 26 lessons valid, catalog valid`
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
- New lessons, new activity types, images, audio, catalog changes.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
