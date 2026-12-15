---
category: delivery
title: "M0-02 API skeleton"
status: in-progress
updated: 2026-12-15
related:
  - 08-delivery/roadmap-tasks.md
  - 04-architecture/tech-stack.md
id: M0-02
milestone: M0
feature: M0-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [api/]
---

# M0-02 API skeleton

## Goal
A strict ASP.NET Core (.NET 10) Minimal API in `api/` with `GET /health`, feature-first folders and one test.

## Start from existing work (already reviewed by the orchestrator: keep it)
Branch `worktree-agent-a88934586f27f7b22` has an almost complete implementation. In your worktree run `git merge --no-edit worktree-agent-a88934586f27f7b22`. **Do not rewrite these files**; only fix what the static checks report.

## Files (expected after the merge)
| File | Purpose |
|---|---|
| `api/DreamyLearn.slnx` | Solution: `src/DreamyLearn.Api`, `tests/DreamyLearn.Api.Tests` |
| `api/Directory.Build.props` | net10.0, Nullable, ImplicitUsings, TreatWarningsAsErrors, AnalysisLevel latest-recommended, EnforceCodeStyleInBuild |
| `api/Directory.Packages.props` | Central package versions (keeps the `Microsoft.OpenApi` 2.7.5 security pin) |
| `api/.editorconfig`, `api/.gitignore` | C# style; `bin/`, `obj/` |
| `api/src/DreamyLearn.Api/Program.cs` | ProblemDetails + `UseExceptionHandler` (no stack traces), OpenAPI in Development, `MapHealthEndpoints()`, `public partial class Program;` |
| `api/src/DreamyLearn.Api/Features/Health/HealthEndpoints.cs` | `GET /health` → `200 {"status":"ok"}` |
| `api/src/DreamyLearn.Api/Common/.gitkeep`, `Infrastructure/.gitkeep` | Empty folders for later |
| `api/src/DreamyLearn.Api/appsettings*.json` | Logging only; **no secrets, no connection strings** |
| `api/tests/DreamyLearn.Api.Tests/*` | xUnit v3 + `WebApplicationFactory` test project |

## Steps
1. Merge the WIP branch (above).
2. Check that `appsettings.json` and `appsettings.Development.json` contain no secret or connection string. If they do, delete those keys.
3. Run the static checks. If `dotnet format --verify-no-changes` fails, run `dotnet format api/DreamyLearn.slnx` once, then recheck.

## Tests to write
Already written: `api/tests/DreamyLearn.Api.Tests/HealthEndpointsTests.cs` → `GetHealth_ReturnsOk` (status 200, body `status == "ok"`). Gate M0-TA runs it.

## Static checks (all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)`, `0 Error(s)`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0

## Out of scope
Database, EF Core, auth, Dockerfile (M0-05).

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
