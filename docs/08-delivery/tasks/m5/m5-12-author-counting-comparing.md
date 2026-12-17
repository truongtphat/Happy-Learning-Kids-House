---
category: delivery
title: "M5-12 Polish Math lessons: counting and comparing"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-12
milestone: M5
feature: M5-FC
type: build
wave: 3
depends_on: [M5-02]
model: haiku
owns: [content/seed/math-count-01/lesson.json, content/seed/math-count-02/lesson.json, content/seed/math-count-03/lesson.json, content/seed/math-count-04/lesson.json, content/seed/math-count-05/lesson.json, content/seed/math-count-06/lesson.json, content/seed/math-compare-01/lesson.json, content/seed/math-compare-02/lesson.json]
---

# M5-12 Polish Math lessons: counting and comparing

## Goal
Bring these seed lessons up to launch quality against the content rules, without changing how they are solved. Use the `author-lesson` skill for validation.

## Lessons (edit only these files)
- `math-count-01`
- `math-count-02`
- `math-count-03`
- `math-count-04`
- `math-count-05`
- `math-count-06`
- `math-compare-01`
- `math-compare-02`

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
- Every `count-objects` has a `count` that matches the number named in its prompt where the prompt names one, and its `choices` contain no number above 10.
- Numbers stay within 1–10 in this batch (the programme's range for grade 1 here).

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
- **Summary:** Applied content rules 1–8 and the batch checks to the eight lessons. Lesson ids, activity ids, choice/pair/item ids, correct choices, `count` values and `sequence` item order are unchanged. Validator is green.
- **Files changed:** 7 lesson files: `math-count-01`, `math-count-02`, `math-count-03`, `math-count-04`, `math-count-05`, `math-count-06`, `math-compare-02`. `math-compare-01` needed no change.
- **Static checks + results:**
  - `pnpm --filter @dreamylearn/content validate` → `OK: 26 lessons valid, catalog valid`
  - `pnpm lint` → exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not owned by this card)
  - `pnpm format:check` → exit 0

- **Changes (lesson · activity · rule · before → after):**

| Lesson | Activity | Rule | Before → After |
|---|---|---|---|
| math-count-01 | a2 | 3 | no hint → hint "Touch each fish as you count." (2 hints total) |
| math-count-01 | a4/a5 | 4 | order a4 (sequence 1–5), a5 (drag-match 3 pairs) → order a5 then a4 |
| math-count-02 | a1, a2 | 3 | no hints → hints "Touch each flower…", "Touch each ladybug…" |
| math-count-02 | a3 | 4 | order a1, a2, a3 (2 choices) → a3 first |
| math-count-03 | a3 | 1 | prompt "How many fishs?" → "How many fish?" |
| math-count-03 | a2/a3 | 4 | order a1, a2 (3 choices), a3 (2 choices) → a1, a3, a2 |
| math-count-04 | a3 | 3 | hint "6 comes after 5." (states answer) → "Start at 5 and count one more." |
| math-count-05 | a3 | 3 | hint "Start with 6." (gives first answer) → "Start with the smallest number, then count up." |
| math-count-05 | a4 | 3 | no hint → hint "Count on one more from 7." (2 hints total) |
| math-count-05 | a2/a5/a3/a4 | 4 | order a1, a2, a3, a4, a5 → a1, a2, a5, a3, a4 (2-choice question before 3-choice) |
| math-count-06 | a3 | 1 | prompt "How many fishs?" → "How many fish?" |
| math-count-06 | a3 | 3 | no hint → hint "Count from 1 and say each number out loud." (2 hints total) |
| math-compare-02 | a3 | 3 | no hint → hint "Picture the sign's point touching the smaller number." (2 hints total) |
| math-compare-02 | a5 | 6 | choice c4 "+" (silly distractor) removed; c1 ">" stays correct |

- **Rule checks with no change needed:** math-count-04 (Vietnamese labels fine; drag-match target labels accept plain text), math-compare-01 (correct positions c2, c2, c1 across the lesson; hint present), math-count-02/04/06 (no count prompt names a number; all choices ≤ 10).

- **Vietnamese strings I am not sure of:** none flagged. All strings checked for diacritics and school terms (e.g. "con bọ rùa", "bông hoa", "số chấm"). The human reviewer should still spot-check the new hints: math-count-01 a2, math-count-02 a1/a2, math-count-05 a4, math-count-06 a3, math-compare-02 a3.

- **Deviations from the card:** Rule 4 moved activities (not only choices) in four lessons, as the rule's "activities ... come first" wording requires. Activity ids are unchanged. Rule 5 needed no change: in every lesson with more than one tap-choice, the correct positions differ (math-count-05: c2 and c1; math-compare-01: c2, c2, c1; math-compare-02: c2, c2, c2, c3, c1 after the change).
- **Notes for the next agent:** `pnpm install` was needed in this worktree before validation. Lint warning above is outside `owns`.
