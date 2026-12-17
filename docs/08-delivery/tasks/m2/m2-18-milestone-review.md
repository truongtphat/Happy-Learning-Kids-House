---
category: delivery
title: "M2-18 Milestone review"
status: todo
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
id: M2-18
milestone: M2
feature: M2-REVIEW
type: review
wave: 11
depends_on: [M2-19]
model: main
owns: [docs/08-delivery/, .claude/skills/]
---

# M2-18 Milestone review

## Goal
Close M2 and make M3 ready to execute.

## Steps
1. All gates passed; push `milestone/m2`, CI green on GitHub (including the new `e2e` job).
2. Collect follow-ups from every M2 report; turn real ones into cards or backlog rows. Known ones: native review of the Vietnamese seed text; remove the unused `levels.*` and `lesson.prompt` locale keys; Nunu pose cutouts (user art) to replace the Nunu placeholders.
3. Create the skills planned for M2 ([skills backlog](../../../07-engineering/skills.md#backlog-create-when-the-code-exists)): `author-lesson`, `new-activity-template`, `ui-component`, `i18n-check`, `perf-budget` (each only if the M2 work showed the workflow repeats); run the `skill-upkeep` milestone review and `check_rules.py`.
4. Update changed docs and the decision log.
5. Cleanup: `python .claude/skills/orchestrate/scripts/cleanup.py`, review, `--apply`.
6. Write Haiku-ready M3 cards (`tasks/m3/`) with feature gates; update `status.md`.
7. Merge `milestone/m2` → `main` and summarize for the user.

## Acceptance criteria
- [ ] All checks green locally and in CI
- [ ] `status.md` points to M3, with its ready tasks listed

## Report (filled in by the orchestrator)
- **Summary:**
- **Follow-ups:**
