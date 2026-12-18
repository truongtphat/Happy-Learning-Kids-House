---
category: delivery
title: "M6-TA Feature A tests: play days, rewards, summary, export and delete"
status: in-progress
updated: 2026-12-18
related:
  - 08-delivery/execution-model.md
id: M6-TA
milestone: M6
feature: M6-FA
type: test
wave: 3
depends_on: [M6-09, M6-10, M6-11, M6-12]
model: haiku
owns: []
---

# M6-TA Feature A tests: play days, rewards, summary, export and delete

## Preconditions
Repo root, branch `milestone/m6`, every card in `depends_on` merged. **Docker must be running** (row 4). If `docker info` fails, report row 4 as `BLOCKED: docker not running` and continue with the other rows.

## Test commands (run in order; continue after a failure)
| # | Command | Pass when |
|---|---|---|
| 1 | `pnpm install --frozen-lockfile` | exit 0 |
| 2 | `dotnet build api/DreamyLearn.slnx -c Release` | `0 Warning(s)` and `0 Error(s)` |
| 3 | `dotnet test api/DreamyLearn.slnx -c Release --no-build --filter "Category!=Integration"` | all pass |
| 4 | `dotnet test api/DreamyLearn.slnx -c Release --no-build --filter "Category=Integration"` | all pass |
| 5 | `dotnet format api/DreamyLearn.slnx --verify-no-changes` | exit 0 |
| 6 | `pnpm api:generate` then `git status --porcelain packages/api-client` | exit 0; the client changes (new `playDay`, summary, export and delete); report the changed files |
| 7 | `pnpm --filter @dreamylearn/api-client test` | all pass |
| 8 | `pnpm lint` and `pnpm format:check` | both exit 0 |
| 9 | `python .claude/skills/security-review/scripts/security_scan.py` | prints `OK` |

## Report (fill in exactly this table, then the failure details with exact error text and test names)
| # | Result (PASS/FAIL/BLOCKED) | Notes |
|---|---|---|
| 1 | PASS | pnpm install --frozen-lockfile exit 0 |
| 2 | PASS | 0 Warning(s), 0 Error(s) |
| 3 | FAIL | Passed 195, Failed 4 of 199. Failed: Hardening.RateLimitingTests.LoginIsLimitedAfterTenRequests, Hardening.SecurityHeadersTests.HealthResponseCarriesTheSecurityHeaders, HealthEndpointsTests.GetHealthReturnsOk (all: app startup InvalidOperationException, see #A), Data.ModelTests.TablesMatchTheDataModel (expected child_profile, actual child_play_day in model) |
| 4 | FAIL | Failed 90 of 90, Passed 0; all failed in ~1 ms because PostgresApiFactory fixture threw in InitializeAsync (same startup exception, see #A). Includes PlayDayTests, AuthFlowTests, StaffAuth, Voices, Packs, Tts tests |
| 5 | PASS | dotnet format --verify-no-changes exit 0 |
| 6 | FAIL | pnpm api:generate exit 1: API host fails to start (same exception, see #A). No client files changed; git status clean |
| 7 | PASS | @dreamylearn/api-client test: 4 passed (4) |
| 8 | PASS | pnpm lint exit 0; pnpm format:check exit 0 |
| 9 | PASS | OK: 4/4 scanners clean |

**Failure details:**

**#A (root cause of #3, #4, #6, most failures):** `System.InvalidOperationException: Body was inferred but the method does not allow inferred body parameters.` Raised while building minimal API route groups (`RequestDelegateFactory.CreateArguments`). Parameters found: `request` (Body Inferred), `db` (Services Inferred), `passwordHasher` (Services Inferred). The handler is likely the register/login handler in `api/src/DreamyLearn.Api/Features/Auth/AuthEndpoints.cs` (around lines 53-57, where `PasswordHasher<ParentAccount> passwordHasher` is a parameter). The request record parameter has no `[FromBody]` and the method does not resolve it as a service. Same error in `Features/Account/AccountEndpoints.cs`, `Children/ChildEndpoints.cs` and `StaffAuth/StaffAuthEndpoints.cs` may apply too: check each handler's parameters. Fix: add `[FromBody]` to the request parameter or check the handler signature. Because the host throws at startup, `pnpm api:generate` (#6) cannot build the OpenAPI document.

**#D (#3 TablesMatchTheDataModel):**
```
Assert.Equal() Failure: Collections differ at index 0
Expected: "child_profile"
Actual:   "child_play_day"
  at DreamyLearn.Api.Tests.Data.ModelTests.TablesMatchTheDataModel() in api/tests/DreamyLearn.Api.Tests/Data/ModelTests.cs:line 31
```
The expected table list in the test does not include the new `child_play_day` table (M6 play days). Either the test list needs `child_play_day` or the model has an unintended table. Not fixed here (test runners never change code).

Other gates: #5 format, #7 client test, #8 lint/format, #9 security scan all passed. Ran in the worktree on milestone/m6 (fast-forwarded from b53d516).

Test runners **never change code or config**: only run, observe, report. Step 6 regenerates a generated client by design; report it, the orchestrator commits it.
