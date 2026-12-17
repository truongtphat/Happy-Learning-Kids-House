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
- **Summary:** Applied content rules 1–8 to the seven lessons. Ids, correct flags, prompts' meaning, `count`, rewards and `sequence` item order are unchanged; only hints, choice order and activity order moved.
- **Files changed:** the seven `content/seed/<id>/lesson.json` files in `owns`, plus this card's Report section.
- **Static checks + results:** `pnpm --filter @dreamylearn/content validate` → `OK: 26 lessons valid, catalog valid` · `pnpm lint` → exit 0 · `pnpm format:check` → exit 0.

Changes (lesson · activity · rule · before → after):
- lang-letters-01 · order · 4 · a1,a2,a3,a4,a5 → a2,a3,a5,a1,a4 (smaller activities first)
- lang-letters-02 · a1 · 3 · no hint → hint added (F: tall line, two short arms) · a3 · 3 · no hint → hint added (H: ladder with a bar) · order · 4 · a4 (5 items) moved after a5 (3 pairs)
- lang-letters-03 · a5 · 5 · choices K,M (M correct, pos 2) → M,K (pos 1; was same position as a1 and a2) · a5 · 3 · hint added · order · 4 · a5 moved to the front (2 choices)
- lang-letters-04 · a5 · 5 · P,R (R correct, pos 2) → R,P (pos 1) · a5 · 3 · hint added · order · 4 · a5 moved to the front (2 choices)
- lang-letters-05 · a3 · 3 · hint "It goes U, V, W..." gave away the sequence → "Go one letter at a time from U. What comes next?" · order · 4 · a1,a2,a3,a4,a5,a6 → a1,a6,a4,a5,a2,a3
- lang-sounds-01 · a2 · 5 · correct at pos 2, same as a1 → choices reordered to cat,apple,ball (cat pos 1) · a1 · 3 · no hint → hint added
- lang-sounds-02 · a2 · 5 · correct at pos 2, same as a1 → goat,egg,fish (goat pos 1) · a1 · 3 · no hint → hint added

Vietnamese strings to review (I'm not certain of these): the hints "Chữ H trông như cái thang có thanh ngang ở giữa.", "Con đọc bảng chữ cái đến L, rồi đọc thêm một chữ nữa." and the same line for Q, "Bắt đầu từ U, rồi đọc từng chữ một theo thứ tự.", "Con đọc chậm từng từ. Từ nào bắt đầu giống nhau?", "Chữ F có một nét dọc cao và hai nét ngang ngắn.". Also "Chạm vào chữ con nghe thấy" ("con" as "the child") was kept from the author; it reads naturally to me.

- **Deviations from the card:** Rule 4 has no fixed metric, so I used the number of choices, items or pairs in each activity and sorted stable (ties keep the author's order). That moved activities in four lessons. No activity id changed. Also ran `pnpm install --frozen-lockfile` in the worktree, which had no node_modules; nothing it produced is committed.
- **Notes for the next agent:** `window` in lang-letters-05 a4 is a distractor, not a picture word for a letter, so I left it. Activity order changed, so if the e2e solver or the progress tests depend on order (not just ids), re-run M5-TB. I did not run the tests.
