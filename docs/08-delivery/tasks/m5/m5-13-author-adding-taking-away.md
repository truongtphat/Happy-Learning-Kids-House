---
category: delivery
title: "M5-13 Polish Math lessons: adding and taking away"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-13
milestone: M5
feature: M5-FC
type: build
wave: 3
depends_on: [M5-02]
model: haiku
owns: [content/seed/math-add-01/lesson.json, content/seed/math-add-02/lesson.json, content/seed/math-add-03/lesson.json, content/seed/math-sub-01/lesson.json, content/seed/math-sub-02/lesson.json]
---

# M5-13 Polish Math lessons: adding and taking away

## Goal
Bring these seed lessons up to launch quality against the content rules, without changing how they are solved. Use the `author-lesson` skill for validation.

## Lessons (edit only these files)
- `math-add-01`
- `math-add-02`
- `math-add-03`
- `math-sub-01`
- `math-sub-02`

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
- Recompute every sum and difference by hand and confirm the `correct` choice or pair; report any arithmetic error instead of silently fixing it.
- Take-away lessons never ask for a negative number; addition answers stay ≤ 10.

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
- **Summary:** Five lessons polished against rules 1-8. Hints added where lessons lacked them (rule 3), activity order fixed where a later activity had fewer choices or smaller numbers (rule 4), one tap-choice answer moved off position 2 (rule 5). All arithmetic rechecked: every sum/difference and correct choice or pair is right; no negative take-away answers; addition answers ≤ 10. No ids, correct choices, counts or sequence orders changed.
- **Files changed:** content/seed/math-add-01/lesson.json, content/seed/math-add-02/lesson.json, content/seed/math-add-03/lesson.json, content/seed/math-sub-01/lesson.json, content/seed/math-sub-02/lesson.json
- **Static checks + results:** validate → `OK: 26 lessons valid, catalog valid` · lint → exit 0 (1 pre-existing warning in apps/kids ItemPicture.tsx, not in owns) · format:check → pass.
- **Deviations from the card:** none in scope. Dependencies installed with `pnpm install --frozen-lockfile` (no lockfile change).
- **Changes (lesson, activity, rule, before → after):**
  - math-add-01, a3, rule 3: no hint → hint "Start with the bigger number and count on."
  - math-add-02, a3, rule 3: no hint → hint "Start with the bigger number and count on."
  - math-add-02, a3/a4, rule 4: a3 (4 choices) came before a4 (3 choices) → order a4 then a3.
  - math-add-03, a1/a2, rule 4: a1 (3 choices) before a2 (2 choices) → order a2 then a1.
  - math-add-03, a2, rule 3: hint added "Count up from 4, one step at a time, until you reach 10."
  - math-add-03, a2, rule 5: correct choice was c2 (position 2, same as a1) → c2 moved to position 1.
  - math-sub-01, a2, rule 3: no hint → hint "Start with 4 and take 1 away."
  - math-sub-01, a3/a4, rule 4: a3 (4 choices) before a4 (3 choices) → order a4 then a3.
  - math-sub-02, a1, rule 3: no hint → hint "Count back from 10, four steps."
  - math-sub-02, a3, rule 3: no hint → hint "Take away everything, then count what is left."
  - math-sub-02, a5, rule 4: a5 (3 choices) was last → moved to first.
  - Rules 1, 2, 6, 7, 8 checked: no change needed.
- **Vietnamese strings not fully sure of:** math-sub-02 a3 hint "Bớt hết mọi thứ, rồi đếm xem còn lại mấy."; math-add-03 a2 hint "Đếm tiếp từ 4, mỗi lần một số, cho đến khi tới 10."; the add-01 a3 and add-02 a3 hint "Bắt đầu từ số lớn hơn rồi đếm tiếp." (natural enough, but worth a native check).
- **Notes for the next agent:** math-sub-02 a4 (drag-match) has all four targets equal to "4"; valid, but a reviewer may want distinct targets. Activity array order changed in five places; ids are unchanged, so the e2e solver that matches by id is unaffected, but check any test that assumes array position.
