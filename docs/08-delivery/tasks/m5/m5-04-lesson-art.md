---
category: delivery
title: "M5-04 Lesson art (you, with the brand-art skill)"
status: todo
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-04
milestone: M5
feature: M5-FD
type: user
wave: 5
depends_on: [M5-09, M5-TB]
model: user
owns: [content/art/]
---

# M5-04 Lesson art (you, with the brand-art skill)

## Goal
You create the lesson pictures. Nunu stays out of item art; these are friendly single objects. Lessons keep working with emoji until a picture exists, so deliver in any order.

## Steps (you do these)
1. Ask the orchestrator for the list: `pnpm --filter @dreamylearn/content art-needs` (slug, emoji, label, lessons). Start with the **launch lessons** named in the [outline](../../../03-content/mvp-lesson-outline.md#launch-set); the other six lessons can wait.
2. Use the `brand-art` skill to write one prompt per picture (or per sheet of 6–9 objects, then crop): 2D soft watercolor object on a plain cream background, no text, no watermark, no brand or character you did not invent.
3. Export each as `content/art/<slug>.webp`, 512×512, ≤ 40 KB. Crop or fill any generator watermark (see the M1 note in status).
4. Tell the orchestrator when a batch is in `content/art/`; they run `pnpm --filter @dreamylearn/content apply-art` (card M5-14) and review.

## Done when
Every launch-lesson picture exists, or you mark the rest as "keep emoji for now".
