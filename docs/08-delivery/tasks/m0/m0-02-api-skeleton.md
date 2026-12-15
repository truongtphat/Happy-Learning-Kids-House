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
wave: 1
depends_on: []
model: sonnet
owns: [api/]
---

# M0-02 API skeleton

## Goal
A minimal, strict ASP.NET Core API in `api/` with a `/health` endpoint, a feature-first folder layout and a passing test project. It is the base for every later backend task.

## Context (read only these)
- `docs/04-architecture/tech-stack.md` § Backend
- `docs/07-engineering/coding-standards.md` §2 (backend structure), §4, §5

## Steps
1. Use the installed .NET 10 SDK. Create `api/DreamyLearn.slnx` with:
   - `api/src/DreamyLearn.Api` (`dotnet new web`)
   - `api/tests/DreamyLearn.Api.Tests` (xUnit v3), referencing the API project.
2. `api/Directory.Build.props`: `TargetFramework net10.0`, `Nullable enable`, `ImplicitUsings enable`, `TreatWarningsAsErrors true`, `AnalysisLevel latest-recommended`, `EnforceCodeStyleInBuild true`.
3. `api/Directory.Packages.props`: central package management for all package versions.
4. `api/.editorconfig`: C# style (file-scoped namespaces, `var` when the type is apparent, `_camelCase` private fields, `PascalCase` constants).
5. API layout: `Features/Health/HealthEndpoints.cs` with `MapHealthEndpoints()` → `GET /health` returns `200 { "status": "ok" }`. Empty `Common/` and `Infrastructure/` folders (with a `.gitkeep`). `Program.cs` stays thin: register services, add OpenAPI (`AddOpenApi`/`MapOpenApi` in Development), map feature endpoints.
6. Security baseline: `UseHttpsRedirection` is not needed (Cloudflare terminates TLS), but add `UseExceptionHandler` + `AddProblemDetails` so clients never see stack traces, and keep `appsettings.json` free of secrets (`appsettings.*.local.json` is git-ignored; use user-secrets or env vars).
7. Make `Program` visible to tests (`public partial class Program;`).
8. Test `HealthEndpointsTests.GetHealth_ReturnsOk` using `WebApplicationFactory<Program>`.

## Acceptance criteria
- [ ] `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors
- [ ] `dotnet test api/DreamyLearn.slnx` → all tests pass
- [ ] `dotnet format api/DreamyLearn.slnx --verify-no-changes` exits 0
- [ ] Running the API and calling `GET /health` returns `{"status":"ok"}`

## Out of scope
- Database, EF Core, auth (M3). Dockerfile (M0-05).

## Report (filled in by the worker)
- **Summary:**
- **Files changed:**
- **Checks run + results:**
- **Deviations from the card:**
- **Follow-ups / notes for the next agent:**
