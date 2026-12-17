---
category: delivery
title: "M5-11 Polish Language lessons: first words"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-11
milestone: M5
feature: M5-FC
type: build
wave: 3
depends_on: [M5-02]
model: haiku
owns: [content/seed/lang-words-01/lesson.json, content/seed/lang-words-02/lesson.json, content/seed/lang-words-03/lesson.json, content/seed/lang-words-04/lesson.json, content/seed/lang-words-05/lesson.json, content/seed/lang-words-06/lesson.json]
---

# M5-11 Polish Language lessons: first words

## Goal
Bring these seed lessons up to launch quality against the content rules, without changing how they are solved. Use the `author-lesson` skill for validation.

## Lessons (edit only these files)
- `lang-words-01`
- `lang-words-02`
- `lang-words-03`
- `lang-words-04`
- `lang-words-05`
- `lang-words-06`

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
- Every English word must be on the Starters list for its topic (outline names the topic). Report any word you suspect is not; do not replace it.
- `lang-words-06`: numbers are written as digits in answers and as words only where the lesson teaches the word.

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
- **Summary:** Polished the six first-word lessons against content rules 1–8. Ids, correct answers, counts, drag pairs and sequence items are unchanged. Rules 1, 2, 6, 7 already passed (no forbidden words, no URLs or `<`, prompts ≤ 12 words).
- **Files changed:** `content/seed/lang-words-01..06/lesson.json` (6 files)
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/content validate` → `OK: 26 lessons valid, catalog valid`
  - `pnpm lint` → 0 errors, 1 warning (react-refresh, outside the content files)
  - `pnpm format:check` → all files pass
- **Changes (lesson · activity · rule · before → after):**
  - 01 · a1 · 3 · no hint → hint added (2 hints total)
  - 01 · a2 · 5 · correct at position 1 → position 2 (choices reordered: cat, dog, bird)
  - 01 · a4 · 5 · correct at position 1 → position 3 (choices reordered: fish, dog, bird)
  - 02 · order · 4 · a1 a2 a3 a4 a5 → a4 a1 a3 a2 a5 (2-choice activity first)
  - 03 · a1 · 3 · no hint → hint added (2 hints total)
  - 03 · order · 4 · a1 a2 a3 a4 a5 → a4 a1 a3 a5 a2
  - 04 · a1 · 3 · no hint → hint added (2 hints total)
  - 04 · order · 4 · a1 a2 a3 a4 → a4 a1 a3 a2
  - 05 · a1 · 3 · no hint → hint added (2 hints total; only a4 had one)
  - 05 · order · 4 · a1..a6 → a4 a5 a1 a3 a6 a2
  - 06 · a1 · 3 · no hint → hint added
  - 06 · a4 · 5 · correct at position 2 (same as a1) → position 1 (choices reordered: seven, six, eight, nine); a4 hint added (2 hints total)
  - 06 · order · 4 · a1 a2 a3 a4 a5 → a1 a5 a2 a4 a3
- **Vietnamese strings to review (not guessed, left as is):**
  - Listen prompts "Chạm vào con vật con nghe thấy" (01 a2) and "Chạm vào hình con nghe thấy" (02, 03, 04, 05 a2). Grammatical but awkward; a reviewer may prefer "… mà con nghe thấy".
  - Listen captions in `targetCaption.vi` are English words: "dog" (01), "blue" (02), "dad" (03), "banana" (04), "ear" (05), "three" (06). Possibly intended as the taught word; please decide.
  - "Xếp các thành viên từ bé đến lớn tuổi" (03 a5): natural enough, flagged for a second look.
  - New hint strings (written by me, need a native check): 01 a1 "Con nghĩ đến con vật kêu meo meo nhé."; 03 a1 "Tìm người phụ nữ lớn tuổi trong gia đình nhé."; 04 a1 "Con tìm loại quả tròn nhé."; 05 a1 "Tìm bộ phận con dùng để chớp mắt nhé."; 06 a1 "Vừa nghe vừa đếm trên ngón tay nhé."; 06 a4 "Con đếm từ một trên ngón tay nhé."
- **Deviations from the card:** Rule 4 (difficulty order) required reordering the activities array, which the card did not list as forbidden; ids are unchanged. Also `pnpm install` was run in this worktree to get the validator.
- **Notes for the next agent:**
  - Starters words not verified offline: `grandma` (03 a4 and a5 items) and `star` (06 a5). Please check against the Starters list; not replaced.
  - Lesson 02 now starts with the Vietnamese-translation question (a4). It is the easiest by choice count, but it is a reading task. Reviewer may want to swap this for a picture activity if it feels too hard.
  - Hints were added only where a lesson was short of the rule 3 minimum; existing hints were kept.
