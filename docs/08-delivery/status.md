---
category: delivery
title: "Project status (handoff entry point)"
status: living
updated: 2026-12-16
related:
  - 08-delivery/execution-model.md
  - 08-delivery/roadmap-tasks.md
---

# Project status

> **Any agent taking over: read this page, then run**
> `python .claude/skills/orchestrate/scripts/tasks.py ready`
> **and open only the cards it lists.** Process: [execution model](execution-model.md).

## Now
- **Phase:** **M1 Visual identity**: cards written 2026-12-15 (`tasks/m1/`); wave 1 (M1-04, M1-05, M1-09) merged, M1-06 merged, gate M1-TA passed and M1-TB passed; M1-08 security review passed
- **Process:** all sub-agents run on Haiku; tests run once per feature at gates M1-TA, M1-TB
- **Security:** every milestone ends with a security review task; see `docs/05-policies/security.md`
- **Branch:** `milestone/m1` (from `main`)

## Milestones
| Milestone | State |
|---|---|
| Planning (docs, decisions, skills, task cards) | ✅ done |
| M0 Foundations | ✅ done 2026-12-15 (16 cards: 10 build, 4 gates, 2 reviews) |
| M1 Visual identity | 🚧 in progress (11 cards: 3 art (user), 4 build, 2 gates, 2 reviews) |
| M2–M7 | 📝 planned |

## Next steps (in order)
1. Orchestrator: M1-07 milestone review (visual UX check at 4 widths, art swap, M2 cards). All M1 art is done.

## Waiting on the user
- Approval of this plan.
- Open questions (not blocking M0): [open-questions.md](../01-product/open-questions.md).

## Recent handoff notes
- 2026-12-16: M1-03 world map + 5 islands v1 approved. They came out 2D watercolor; the user chose to keep them: backgrounds 2D, characters 3D (decision log; brand-art skill updated). All M1 art done; M1-07 is next.
- 2026-12-16: M1-01 (Nunu v2) and M1-02 (logo, app icon, new PWA icons incl. maskable) approved and merged. Art masters in `docs/02-brand/assets/`; the image tool adds a corner sparkle watermark, so crop or fill it in derived app files.
- 2026-12-16: All M1 build cards, gates and the security review are done. Only the user art cards (M1-01…M1-03) remain before the M1-07 milestone review.
- 2026-12-15: M1 cards written (M0-11 step 5 had been skipped). M1-06 now uses placeholder art and depends on the new M1-09 layout components instead of M1-03 (decision log).
- 2026-12-15: gitleaks installed (winget); this shell's PATH may lack it: prefix `export PATH="$PATH:$(cygpath -u "$LOCALAPPDATA")/Microsoft/WinGet/Packages/Gitleaks.Gitleaks_Microsoft.Winget.Source_8wekyb3d8bbwe"` (Git Bash; `cygpath` is required, the raw Windows path breaks PATH) if the hook says it's missing. Hooks are active again (no more `LEFTHOOK=0`).
- 2026-12-15: Commits currently use `LEFTHOOK=0` because gitleaks isn't installed; run `security_scan.py` before each such commit. `content` package renamed `@dreamylearn/content` (pnpm-audit false positive, see decision log).
- 2026-12-15: Evidence-based skill review after M0-01…05 (see [skills review notes](../07-engineering/skills.md#review-notes)). `run-task`/`orchestrate` got lines for the mistakes seen; `safe-refactor` trimmed; card states no longer copied here.
- 2026-12-15: M0-01/M0-02 merged (Haiku). New rules: milestone cleanup (`cleanup.py`) and the `project-rules` skill. Skill scripts made UTF-8 safe and able to launch pnpm on Windows. Old WIP branches `worktree-agent-a70e…`/`a889…` are superseded; delete them at M0 cleanup.
- 2026-12-15: First wave-1 run (Sonnet) stopped when the session ended; its partial work is saved as WIP commits on branches `worktree-agent-a70e41c9e9a8a1c8a` (M0-01) and `worktree-agent-a88934586f27f7b22` (M0-02, nearly complete). Process switched to Haiku sub-agents + per-feature test gates; all M0 cards rewritten Haiku-ready.
- 2026-12-15: Planning finished. Toolchain on the dev machine: Node 25, pnpm 10.27, .NET SDK 10.0.401, Docker 29, Python 3.12. GitHub remote: `truongtphat/Happy-Learning-Kids-House`.
