---
category: delivery
title: "M1-03 World map and island landmarks"
status: done
updated: 2026-12-16
related:
  - 08-delivery/roadmap-tasks.md
  - 02-brand/mascot-nunu.md
id: M1-03
milestone: M1
feature: M1-ART
type: art
wave: 2
depends_on: [M1-01]
model: user
owns: [docs/02-brand/assets/]
---

# M1-03 World map and island landmarks

## Goal
World map plus the 5 island landmark illustrations (Language, Math, Science, Logic, Stories), in the calm palette (island marker tints from `docs/02-brand/color-and-eye-comfort.md`).

## Steps
1. Use the `brand-art` skill.
2. Save sources as PNG in `docs/02-brand/assets/` (`world-map-v1.png`, `island-<subject>-v1.png`, ≥ 1600 px wide).
3. The orchestrator runs the M1-05 image pipeline on them when M2 swaps the prototype placeholders for real art.

## Acceptance criteria
- [x] Approved by the user; landmarks readable at phone size
- [x] No text baked into the images (UI text must be translatable)

## Report (filled in by the user / orchestrator)
- **Summary:** World map + 5 islands v1 approved 2026-12-16 (2D watercolor style, see decision log). Review notes in `02-brand/mascot-nunu.md`.
- **Files added:** `docs/02-brand/assets/world-map-v1.png`, `island-{language,math,science,logic,stories}-v1.png`
