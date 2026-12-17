---
category: content
title: "Curriculum alignment"
status: decided
updated: 2026-12-17
related:
  - 03-content/lesson-pack-format.md
  - 04-architecture/data-model.md
---

# Curriculum alignment

**Decision:** follow **both** frameworks and tag every lesson to each one where it applies.

| Framework | Used for | Range |
|---|---|---|
| **Vietnam GDPT 2018** (Chương trình giáo dục phổ thông 2018) | Math Island (and English where it overlaps) | Grades 1–2 |
| **Cambridge English Young Learners: Pre-A1 Starters** | Language Island (English) | Pre-A1 |

## How tagging works
- Each lesson carries a `curriculum` list (see [lesson pack format](lesson-pack-format.md)), stored in `curriculum_tag` / `lesson_curriculum` (see [data model](../04-architecture/data-model.md)).
- Parents can later see progress per skill, e.g. "Grade 1 Math: counting to 10 ✓".
- The launch lessons and what each teaches: [MVP lesson outline](mvp-lesson-outline.md).
- Tag codes (`code`) are listed in [curriculum codes](curriculum-codes.md). Cambridge codes are verified; the GDPT math codes are `unverified` until checked against Circular 32/2018.

## MVP content (M5)
- **Language Island, Level 1** (~10 lessons): letters A–Z, letter sounds, first words (Starters vocabulary: animals, colours, family, numbers).
- **Math Island, Level 1** (~10 lessons): counting 1–10, comparing (more/less), number recognition, simple addition within 10.
