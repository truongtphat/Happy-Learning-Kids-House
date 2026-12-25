---
category: delivery
title: "M16-TA Gate: from an AI tool to the child's lesson"
status: in-progress
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-TA
milestone: M16
feature: M16-FC
type: test
wave: 10
depends_on: [M16-05, M16-06, M16-08, M16-09, M16-10]
model: main
owns: [api/tests/, apps/admin/e2e-stack/]
---

# M16-TA Gate: from an AI tool to the child's lesson

## Goal
Prove the whole way, and that nothing goes around the review.

## Before the run
- `ai-access.spec.ts` (Studio stack): request with an account → approve → an MCP client opens the sign-in → "Allow" → it creates a lesson, a coloring picture and a scene → inbox → accept or decline → publish as admin → the kids app shows it → numbers on the usage page are right.
- The same shorter for a guest with a key.
- A list of **every** MCP tool with each kind of access: contributor, guest, admin, missing area, disconnected or ended, paused, switched off.
- For every tool: before and after, published files and catalog are the same.
- `a11y.spec.ts`: new pages.

## Test commands
| # | Command | Pass when |
|---|---|---|
| 1 | `dotnet test --solution api/DreamyLearn.slnx` (needs Docker) | all pass |
| 2 | `pnpm test` | all pass |
| 3 | Studio and kids `e2e:stack` (need Docker) | all pass |
| 4 | New migrations on a copy from the end of M15 | nothing lost; old staff keep their rights |
| 5 | MCP Inspector, the test tool of the MCP project, against the local server | connects, lists and calls without warnings |
| 6 | 60 calls a minute for 5 minutes | under 300 ms for 95 %, except uploads |
| 7 | `i18n-check` and `ux-review` skills | clean |

## Report
