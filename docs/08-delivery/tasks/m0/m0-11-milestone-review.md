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
wave: 6
depends_on: [M0-01, M0-02, M0-03, M0-04, M0-05, M0-06, M0-07, M0-08, M0-09, M0-10, M0-12]
model: opus
owns: [docs/, .claude/skills/, AGENTS.md]
---

# M0-11 Milestone review (orchestrator)

## Goal
Close M0 cleanly and make M1 ready to execute.

## Steps
0. M0-12 security review is done, with no open critical/high findings.
1. On `milestone/m0`: `pnpm install && pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm build`, the `dotnet` build/test/format steps, and the docs check. All green.
2. Collect the "Follow-ups" from every M0 card report; turn real ones into cards or backlog rows.
3. Update docs that changed during M0 (e.g. tech-stack versions) and the decision log.
4. Run the `skill-upkeep` milestone review.
5. Write the detailed M1 task cards (`tasks/m1/`) from `roadmap-tasks.md`, and update `status.md`.
6. Open a PR `milestone/m0 → main` and summarize it for the user.

## Acceptance criteria
- [ ] All checks green locally and in CI
- [ ] `status.md` points to M1, with its ready tasks listed
- [ ] PR opened

## Report (filled in by the orchestrator)
- **Summary:**
- **Follow-ups:**
