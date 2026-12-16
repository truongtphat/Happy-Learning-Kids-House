---
category: delivery
title: "M1-07 Milestone review"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 08-delivery/status.md
id: M1-07
milestone: M1
feature: M1-REVIEW
type: review
wave: 5
depends_on: [M1-01, M1-02, M1-03, M1-08]
model: main
owns: [docs/08-delivery/]
---

# M1-07 Milestone review (orchestrator)

## Goal
Close M1 and make M2 ready to execute.

## Steps
0. M1-08 security review done, no open critical/high findings.
1. Both gates passed; push `milestone/m1`, CI green on GitHub.
2. **Visual UX review** of the prototype journey with the `ux-review` skill at 375 / 820 portrait / 1180 landscape / 1366 px, in EN and VI (Playwright screenshots or responsive mode). Every failure on targets, contrast, navigation or overflow is fixed before closing.
3. Art: the user's M1-01…M1-03 results are approved and in `docs/02-brand/assets/`; replace the PWA icons with M1-02's icon (run the image pipeline / resize to 192 + 512).
4. Collect follow-ups from every M1 report; turn real ones into cards or backlog rows.
5. Update changed docs and the decision log; run the `skill-upkeep` milestone review and `check_rules.py`.
6. Cleanup: `python .claude/skills/orchestrate/scripts/cleanup.py`, review, `--apply`.
7. Write Haiku-ready M2 cards (`tasks/m2/`) with feature gates; update `status.md`.
8. Merge `milestone/m1` → `main` (PR or local merge, as in M0) and summarize for the user.

## Acceptance criteria
- [x] All checks green locally and in CI
- [x] UX review passed at all four widths, EN + VI
- [x] `status.md` points to M2, with its ready tasks listed

## Report (filled in by the orchestrator)
- **Summary:** M1 closed 2026-12-17. Security review M1-08 passed; gates M1-TA/TB passed; local checks and GitHub CI green. Visual UX review at 375 / 820p / 1180l / 1366 in EN + VI (32 screens, new `ux-review/scripts/screens.mjs`) found and fixed two problems: the island title was clipped to zero width at 375 px (TopBar now wraps the title to its own row), and the heading font Fredoka had no Vietnamese glyphs (replaced by Baloo 2, decision log). All M1 art approved (Nunu v2, logo/icon v1, world map + 5 islands v1; backgrounds 2D, characters 3D); PWA icons were replaced in M1-02. Skill review done (`skills.md` review notes), `check_rules.py` OK, cleanup applied (3 merged worktree branches, 6 leftover folders). 32 Haiku-ready M2 cards written.
- **Follow-ups:** (all in M2 cards or the M2 review) art into the app with the watermark covered (M2-23); real data on map/island (M2-06/07); native review of the VI seed text and removal of unused prototype locale keys (M2-18); Nunu pose cutouts as user art to replace the Nunu placeholders (M2-18 backlog); optional art v2 fixes (grayer sea, softer Logic hedges) noted in the mascot doc.
