---
category: delivery
title: "M1-07 Milestone review"
status: todo
updated: 2026-12-15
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
- [ ] All checks green locally and in CI
- [ ] UX review passed at all four widths, EN + VI
- [ ] `status.md` points to M2, with its ready tasks listed

## Report (filled in by the orchestrator)
- **Summary:**
- **Follow-ups:**
