---
category: delivery
title: "M0-11 Milestone review"
status: todo
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 07-engineering/skills.md
id: M0-11
milestone: M0
feature: M0-REVIEW
type: review
wave: 7
depends_on: [M0-TA, M0-TB, M0-TC, M0-TD, M0-12]
model: main
owns: [docs/, .claude/skills/, AGENTS.md]
---

# M0-11 Milestone review (orchestrator)

## Goal
Close M0 cleanly and make M1 ready to execute.

## Steps
0. M0-12 security review is done, with no open critical/high findings.
1. All four feature gates (M0-TA…M0-TD) passed; push `milestone/m0` and confirm CI is green on GitHub.
1b. Visual check of the kids shell with the `ux-review` skill at 375 / 820 / 1180 / 1366 px, plus an offline reload.
2. Collect the "Follow-ups" from every M0 card report; turn real ones into cards or backlog rows.
3. Update docs that changed during M0 (e.g. tech-stack versions) and the decision log.
4. Run the `skill-upkeep` milestone review and the `project-rules` milestone check (`check_rules.py`).
4b. Cleanup: `python .claude/skills/orchestrate/scripts/cleanup.py`, review, then `--apply`; delete any leftover unmerged WIP branches that are superseded.
5. Write Haiku-ready M1 cards (`tasks/m1/`): build cards + one test gate per feature (see `task-template.md`), and update `status.md`.
6. Open a PR `milestone/m0 → main` and summarize it for the user.

## Acceptance criteria
- [ ] All checks green locally and in CI
- [ ] `status.md` points to M1, with its ready tasks listed
- [ ] PR opened

## Report (filled in by the orchestrator)
- **Summary:**
- **Follow-ups:**
