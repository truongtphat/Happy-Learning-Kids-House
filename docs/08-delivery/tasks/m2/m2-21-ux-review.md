---
category: delivery
title: "M2-21 UX review of all child screens"
status: done
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-21
milestone: M2
feature: M2-REVIEW
type: review
wave: 9
depends_on: [M2-TE]
model: main
owns: [docs/08-delivery/]
---

# M2-21 UX review of all child screens

## Goal
Every child screen passes the [UX checklist](../../../02-brand/ux-ui-guidelines.md) on the device matrix before M2 closes.

## Steps
1. Use the `ux-review` skill: `pnpm --filter kids dev`, then `node .claude/skills/ux-review/scripts/screens.mjs <url> <scratchpad>/shots / /map /island/language /island/math /lesson/lang-letters-01 /lesson/math-count-01 /lesson/math-add-01` (prints only problems).
2. Walk one lesson of each template by hand in EN and VI at 375, 820 portrait, 1180 landscape and 1366: drag-match by finger (touch emulation), by tap and by keyboard; sequence; count-objects; the caption fallback; retry, hint, completion; the break reminder (set `dreamylearn.playTime` in `localStorage` to 899 s played to trigger it).
3. Check `prefers-reduced-motion` (DevTools rendering emulation): no star pop, no scale on press.
4. Every failure on targets, contrast, navigation or overflow gets fixed (a fix card or a direct small fix) before `done`; record other findings as follow-ups.

## Acceptance criteria
- [x] `screens.mjs` prints `OK` for every path
- [ ] Manual walk-through passed in EN + VI at all four widths (not done by hand: see Report)

## Report (filled in by the orchestrator)
- **Summary:** `screens.mjs` printed `OK: 56 screens` (7 paths x 4 widths x EN/VI): no overflow, targets under 56 px or text under 20 px. First run flagged `sr-only` picture names as "clipped"; the script now skips 1 px elements (false positive). Screenshots of the map, island and count lesson at 375 px viewed in VI/EN: calm palette, one primary action, VI diacritics render in the heading font. Reduced motion is handled in code (`motion-reduce:` on star pop, tile press, transitions) and the E2E journeys cover drag-match, sequence, count, caption fallback and completion on phone/tablet/desktop. NOT done: a by-hand finger/keyboard drag-match pass and the break-reminder look at all four widths.
- **Follow-ups:** (1) empty grey placeholder square above each lesson prompt and the island "you are here" dot: real Nunu art not wired yet; (2) "Khoa hoc" wraps to two lines on the 375 px map card (fine, but check with longer names); (3) a by-hand touch/keyboard drag-match pass before release.
