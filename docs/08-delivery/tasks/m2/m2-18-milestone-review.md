---
category: delivery
title: "M2-18 Milestone review"
status: done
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
- [x] All checks green locally and in CI
- [x] `status.md` points to M3, with its ready tasks listed

## Report (filled in by the orchestrator)
- **Summary:** Full local check green (lint, format, typecheck, tests, build, size 121.58 kB, dotnet test). Pushed `milestone/m2`; CI green on all five jobs including the new `e2e` job. Created skills `i18n-check` (with script), `new-activity-template`, `author-lesson`, `perf-budget`; `ui-component` stays in the backlog (only M1 built components). Removed 9 unused locale keys found by the new i18n script. Merged agent worktrees cleaned (30). Merged `milestone/m2` (with M1) into `main` and pushed. M3 waves 1–2 are carded; later waves are carded when their dependencies exist (decision log).
- **Follow-ups:** Vietnamese seed text needs a native review; Nunu pose cutouts (user art); a by-hand touch/keyboard drag-match pass; check the kids CSP on the deployed site; GitHub reported Dependabot alerts on the default branch at push time (review them at M3-13); `ItemPicture.tsx` lint warning.
