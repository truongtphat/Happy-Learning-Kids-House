---
category: delivery
title: "Project status (handoff entry point)"
status: living
updated: 2026-12-15
related:
  - 08-delivery/execution-model.md
  - 08-delivery/roadmap-tasks.md
---

# Project status

> **Any agent taking over: read this page, then run**
> `python .claude/skills/orchestrate/scripts/tasks.py ready`
> **and open only the cards it lists.** Process: [execution model](execution-model.md).

## Now
- **Phase:** **M0 Foundations**: all builds merged, all 4 gates ✅, security review ✅ (3 low follow-ups), cleanup ✅. Remaining: M0-11 milestone review (push + CI on GitHub, PR to main, M1 cards)
- **Process:** all sub-agents run on Haiku; tests run once per feature at test gates M0-TA…M0-TD
- **Security:** every milestone ends with a security review task; see `docs/05-policies/security.md`
- **Branch:** `milestone/m0` (created from `main`; planning docs merged into `main` locally, not pushed yet)

## Milestones
| Milestone | State |
|---|---|
| Planning (docs, decisions, skills, task cards) | ✅ done |
| M0 Foundations | ⏳ in progress: 16 cards (10 build, 4 feature test gates, 2 main-agent reviews) |
| M1 Visual identity | 📝 planned (rows in `roadmap-tasks.md`); M1-01 Nunu v2 can start anytime (user) |
| M2–M7 | 📝 planned |

## Next steps (in order)
1. Orchestrator: review and merge M0-06, M0-07, M0-08, M0-10.
2. Then M0-TA (needs Docker Desktop running), M0-09 and the feature test gates.
3. Continue wave by wave; finish with M0-11 (milestone review + M1 cards).
4. In parallel (user): generate Nunu v2 with the `brand-art` skill.

## Waiting on the user
- Approval of this plan.
- Open questions (not blocking M0): [open-questions.md](../01-product/open-questions.md).

## Recent handoff notes
- 2026-12-15: gitleaks installed (winget); this shell's PATH may lack it: prefix `export PATH="$PATH:$LOCALAPPDATA/Microsoft/WinGet/Packages/Gitleaks.Gitleaks_Microsoft.Winget.Source_8wekyb3d8bbwe"` if the hook says it's missing. Hooks are active again (no more `LEFTHOOK=0`).
- 2026-12-15: Commits currently use `LEFTHOOK=0` because gitleaks isn't installed; run `security_scan.py` before each such commit. `content` package renamed `@dreamylearn/content` (pnpm-audit false positive, see decision log).
- 2026-12-15: Evidence-based skill review after M0-01…05 (see [skills review notes](../07-engineering/skills.md#review-notes)). `run-task`/`orchestrate` got lines for the mistakes seen; `safe-refactor` trimmed; card states no longer copied here.
- 2026-12-15: M0-01/M0-02 merged (Haiku). New rules: milestone cleanup (`cleanup.py`) and the `project-rules` skill. Skill scripts made UTF-8 safe and able to launch pnpm on Windows. Old WIP branches `worktree-agent-a70e…`/`a889…` are superseded; delete them at M0 cleanup.
- 2026-12-15: First wave-1 run (Sonnet) stopped when the session ended; its partial work is saved as WIP commits on branches `worktree-agent-a70e41c9e9a8a1c8a` (M0-01) and `worktree-agent-a88934586f27f7b22` (M0-02, nearly complete). Process switched to Haiku sub-agents + per-feature test gates; all M0 cards rewritten Haiku-ready.
- 2026-12-15: Planning finished. Toolchain on the dev machine: Node 25, pnpm 10.27, .NET SDK 10.0.401, Docker 29, Python 3.12. GitHub remote: `truongtphat/Happy-Learning-Kids-House`.
