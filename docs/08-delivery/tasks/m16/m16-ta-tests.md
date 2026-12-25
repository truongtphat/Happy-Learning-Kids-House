---
category: delivery
title: "M16-TA Gate: from an AI tool to the child's lesson"
status: done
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
**All pass (2026-12-25).**

| # | Result |
|---|---|
| 1 | 1,134 of 1,134 |
| 2 | all pass |
| 3 | kids 20 of 20; Studio 12 passed, 7 skipped (one screen size only) |
| 4 | a database filled by the M15 version (40 families, progress, sessions, an open draft): 669 rows in 29 tables the same after the upgrade. Old admin, author and reviewer sign in with their roles; new areas start empty |
| 5 | connects, lists 9 tools, 7 guides and 3 prompts for a guest, and calls, without warnings |
| 6 | 290 calls in 5 minutes (58 a minute, just under the limit) with two guest keys, a fifth of them saving: 95 % within 47 ms, slowest 129 ms. A first run next to other test runs had 554 ms and does not count |
| 7 | clean; the new goal picker seen on a computer and a phone, in both languages |

**Every tool with every access:** `Mcp/ToolAccessTests.cs`. **Published files stay the same:** `NoToolPublishesEvenForAnAdmin`, after every tool.

| Found by the gate | Fixed |
|---|---|
| The Studio said "Ready for review" for a lesson without a learning goal, which the server refuses; the code had to be typed from memory | goals are chosen by name, a missing one is in the list of things to fix |
| Only goals of published lessons were known, so "goals without a lesson" could never find one | `content/goals.json`, brought in by `import-catalog`; `list_curriculum` starts with the goals with the fewest lessons |
| `GET /mcp` was answered with 401 instead of 405; the Inspector then showed no tools at all | both addresses answer 405 to whoever has access |
| An empty lesson showed a raw English schema message, also in Vietnamese | our own sentence, once |
| The drag measurement failed next to other browsers | it runs alone, after the others |

**Worth knowing**
- A guest has 300 calls a day: five minutes at full speed use them up.
- The Inspector's `--strict` mode warns that optional arguments have two types (`string` or `null`). That is valid and only matters for tools with a smaller schema language, such as Gemini, which are not on our list.
