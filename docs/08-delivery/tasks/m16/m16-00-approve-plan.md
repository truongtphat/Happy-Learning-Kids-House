---
category: delivery
title: "M16-00 Approve the M16 plan"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-00
milestone: M16
feature: M16-FA
type: user
wave: 1
depends_on: [M15-14]
model: user
owns: []
---

# M16-00 Approve the M16 plan

**The user approved the plan on 2026-12-23.** What is left here is the preparation, when the milestone starts. Ask again only if the cards have to change in a way the user would notice.

## Goal
Nothing is built until you approve the [M16 plan](../../m16-plan.md).

## First (orchestrator)
1. Compare the cards with what M13 to M15 built.
2. Read the current MCP specification and the docs of the C# package, Claude Code, Codex and Claude's connectors again. Correct the technical choices if needed.

## Steps (you)
Read [the approved points](../../m16-plan.md#approved-points) and the Vietnamese texts. Approve, or say what to change.

## After approval (orchestrator)
Log the approval and the new packages. Add "AI tools make drafts, only an admin publishes" to `content-workflow.md`, `security.md` and `AGENTS.md` (`project-rules` skill). Create `milestone/m16`.

## Report
Approved by the user on 2026-12-25 with all remaining milestones. Compared with the code after M15: creating lessons exists since M20 and scenes since M15, so the plan fits. The technical choices were checked again; results are in the [plan](../../m16-plan.md#technical-choices).

The lawyer has not seen the contributor terms yet, so requests stay off and only the user has access until then.
