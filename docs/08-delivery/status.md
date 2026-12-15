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
- **Phase:** planning complete → **M0 Foundations** ready to execute
- **Security:** every milestone ends with a security review task; see `docs/05-policies/security.md`
- **Branch:** `docs/mvp-planning` (all planning docs; not merged yet)
- **Next milestone branch:** `milestone/m0` (to be created from `main` after merging the docs)

## Milestones
| Milestone | State |
|---|---|
| Planning (docs, decisions, skills, task cards) | ✅ done |
| M0 Foundations | ⏳ ready: 12 cards in `tasks/m0/` (incl. M0-12 security review) |
| M1 Visual identity | 📝 planned (rows in `roadmap-tasks.md`); M1-01 Nunu v2 can start anytime (user) |
| M2–M7 | 📝 planned |

## Next steps (in order)
1. User: approve the plan; merge `docs/mvp-planning` → `main`; create `milestone/m0`.
2. Orchestrator: run wave 1 (M0-01, M0-02) in parallel with the `orchestrate` skill.
3. Continue wave by wave; finish with M0-11 (milestone review + M1 cards).
4. In parallel (user): generate Nunu v2 with the `brand-art` skill.

## Waiting on the user
- Approval of this plan.
- Open questions (not blocking M0): [open-questions.md](../01-product/open-questions.md).

## Recent handoff notes
- 2026-12-15: Planning finished. Toolchain on the dev machine: Node 25, pnpm 10.27, .NET SDK 10.0.401, Docker 29, Python 3.12. GitHub remote: `truongtphat/Happy-Learning-Kids-House`.
