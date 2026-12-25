---
category: delivery
title: "M16-04 API: MCP server and usage metrics"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-04
milestone: M16
feature: M16-FB
type: build
wave: 8
depends_on: [M16-03]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/, .env.example]
---

# M16-04 API: MCP server and usage metrics

## Goal
`/mcp` answers real AI tools, safely, and counts every call.

## Files
`Features/Mcp/`: `McpSetup.cs`, `McpCaller.cs` (person or guest, areas, tool name), `CallRecorder.cs`, `CallLimits.cs`, `ToolAnswer.cs`, `UsageEndpoints.cs`, `UsageCleanup.cs`; first tools `get_guide`, `list_my_work`; migration `AddAiUsage`. It grows from the trial of M16-14.

## Rules
- Streamable HTTP without sessions. `/mcp` takes only a connection made by signing in, and its 401 points to the sign-in. `/mcp/guest` takes only a guest key, and its 401 announces nothing. Behind both is the same server.
- The `Origin` header, when present, must be on a list. No CORS for `/mcp`. Body ≤ 512 KB.
- **The list of tools shows only what the person may use**, and each call checks the area again.
- **Own database login** `dreamylearn_mcp`: rights only on content, proposals, access and usage tables; none on parents, children, progress, passes, devices, paths. Created by the deployment script; its connection string is in `.env`. Tests use it too.
- MCP code lives behind services that do not know children, parents or progress. An architecture test forbids `Features/Mcp` to use those types.
- **Answers:** short structured data. Problems are normal answers with code, place and a hint, so the AI can correct itself; no stack traces. Text from content sits in a field `content`, with the note that it is data, not instructions.
- Lists give 50 at most, with a cursor. Tools that only read are marked so.
- **Recorder:** wraps every tool. A row in `ai_call` and an addition to `ai_usage_day`; a failure to record never fails the call. **Counting for limits is separate, comes first and refuses when it fails.**
- The name of the tool is the one of the connection; for guests, what the tool says, marked so.
- Refused calls (limit, area) are recorded too.
- Limits from the [spec](../../../01-product/ai-access-spec.md#limits), counted per person, in the database for the day.
- 50 refused calls in 10 minutes pause the connection.
- Cleanup once a day: calls after 90 days, totals after 400.

| Method and address | Who | Does |
|---|---|---|
| `GET /staff/ai-usage?from&to` | admin all, contributor own | totals by day, person, AI tool, MCP tool; errors by code; made, sent, accepted, declined |

## Tests to write
| Test file | Asserts |
|---|---|
| `Integration/McpTests.cs` | with the package's own client: connect, list, call; both addresses with no, the wrong and the other kind of credential; missing area; Studio token refused; foreign origin; too large |
| `Mcp/CallRecorderTests.cs` | success, problem, error, refused; **no argument text in any row**; recording fails → call works |
| `Mcp/CallLimitsTests.cs` | minute and day; admin factor |
| `Mcp/ArchitectureTests.cs` | no way to family data |
| `Integration/AiUsageTests.cs` | numbers add up; contributor sees only own |

**Attack tests of this card:** C3, C5, C6, D1, D11, E1, E2, E3, E4, F1, F2 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Built (2026-12-25).** Both addresses answer the package's own client.

| Different from the card, or worth knowing | Why |
|---|---|
| Tests are in `Integration/McpTests.cs`, `Integration/McpLimitTests.cs` and `Mcp/McpArchitectureTests.cs`; `Mcp/McpSamples.cs` needs an example call for each new tool, or a test fails | The tests about limits and numbers need the real database |
| `prepare-mcp-login` creates the database login, not a deployment script | There is no deployment yet, and the tests use the same command |
| The pause counts the current and the last ten minutes, so 10 to 20 minutes | One number per ten minutes is enough, and simple |
| The admin's pause comes after 500 refused calls | Same factor as the other limits |
| Proposals of one person are counted under an advisory lock instead of a lock on the account row | The restricted login may not change accounts |
| `rounds` in the numbers: how often accepted work was sent | M16-09 shows the average |

**For M16-05 and M16-06:** new tools need `ForArea`, an answer with `id`, and a line in `McpSamples`. `UsageEndpoints` already names `create_lesson`, `start_lesson_version`, `submit_lesson`, `propose_…` and `update_proposal`; change it there if a tool gets another name. **For M16-10:** `Guides/start.md` is a first version.
