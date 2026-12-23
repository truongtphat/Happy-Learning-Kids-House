---
category: delivery
title: "M13-08 Final pictures in place"
status: todo
updated: 2026-12-23
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-08
milestone: M13
feature: M13-ART
type: build
wave: 7
depends_on: [M13-01, M13-02, M13-TA]
model: main
owns: [apps/kids/public/art/nunu/, apps/kids/src/shared/ui/nunu.ts, packages/image-pipeline/nunu-outlines.json, content/scenes/, docs/02-brand/mascot-nunu.md]
---

# M13-08 Final pictures in place

## Goal
The approved art replaces the drawings, and all ten poses are used.

## Steps
1. Cut out each approved pose, 480 px high, feet on the lower edge, ≤ 25 KB. Save the sheets as `docs/02-brand/assets/nunu-poses-v1-<n>.png`.
2. Per pose: scarf outline, layers, eye position, `available: true`.
3. Backgrounds as WebP, 1600 px wide; friends 512 px. Stay under 200 KB per scene.
4. Place friends again on the new backgrounds, wide and phone. Raise both scenes to version 2.
5. New sections in the mascot doc (pictures, prompts, tool, **Good**, **Fix in v2**); prompt log.
6. Show the user every pose with every outfit, and both scenes at phone, iPad and desktop size. **The user approves.**
7. Run gate commands 1–6 of M13-TA again.
8. Delete `docs/02-brand/scene-prototype/` and its links.

Art may arrive in parts: poses without a picture keep their fallback, and this card stays open or the rest moves to M15, as the user prefers.

## Static checks
As M13-06.

## Report
