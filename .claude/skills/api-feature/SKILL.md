---
name: api-feature
description: Add a DreamyLearn API feature (a .NET vertical slice: endpoints, request/response records, validation, authorization, tests) and regenerate the TypeScript client. Use whenever an endpoint under api/src/DreamyLearn.Api/Features/ is added or changed.
---

# Add an API feature

Docs: `docs/04-architecture/` (API, data model), `docs/05-policies/security.md` §2, `docs/07-engineering/`. Reference slices to copy: `Features/Children` (CRUD, ownership), `Features/Sync` (idempotent write), `Features/Auth`.

1. **One folder per feature:** `Features/<Name>/` with `<Name>Endpoints.cs` (a static class with `Map<Name>Endpoints(this IEndpointRouteBuilder)`), `<Name>Requests.cs` (records + a static validator), and pure helpers for logic. Endpoints stay thin; logic lives in pure functions or services.
2. **Wire it:** one `app.Map<Name>Endpoints();` line in `Program.cs`. Schema changes: `dotnet ef migrations add <Name> --project api/src/DreamyLearn.Api`, review the generated SQL, never edit an applied migration. `dotnet ef database update` needs `--connection` (the design-time factory never reads configuration). **Tables and queries follow `docs/04-architecture/database-design.md`:** name the query each index serves, check `EXPLAIN` for whole-table reads, use rows instead of a column per language or kind, real foreign and unique keys, and an end date for rows that keep growing.
3. **Security by default:** the fallback policy already denies anonymous calls; use `AllowAnonymous()` only for public reads. Every query that touches family data is scoped by `user.GetParentId()` (another parent's row returns 404, not 403). Sensitive or guessable inputs (PINs, logins) get a named rate-limit policy in `Features/Hardening/RateLimiting.cs`.
4. **Input and errors:** validate every request in a pure validator; return `TypedResults.Problem` with `errors: ["snake_case_code"]` (400 invalid, 401/404/409 as fitting). Never log bodies, tokens or PINs; never return stack traces. Cap list sizes and string lengths.
5. **Declare responses:** `.WithName(...)`, `.Produces<T>(...)`, `.ProducesProblem(...)` on every endpoint so the OpenAPI document and the client are accurate.
6. **Tests (in the same change):** xUnit unit tests for validators and pure logic; integration tests in `api/tests/DreamyLearn.Api.Tests/Integration/` using `PostgresApiFactory` (Docker) including an **authorization test** (a second parent cannot read or change the first one's data).
7. **Client:** `pnpm api:generate` regenerates `packages/api-client/src/schema.d.ts`; commit the result. New error codes go into `apps/kids/src/shared/api/error-codes.ts` with EN and VI strings (`i18n-check` skill).
8. **Technical docs, same commit:** module map, data model with diagram, flows, error codes, settings (`docs/07-engineering/technical-documentation.md` says which).
9. **Checks:** `dotnet build api/DreamyLearn.slnx` (0 warnings), `dotnet format api/DreamyLearn.slnx --verify-no-changes`, `dotnet test --solution api/DreamyLearn.slnx`, `pnpm --filter @dreamylearn/api-client test`, `python .claude/skills/project-docs/scripts/check_docs.py`, `python .claude/skills/project-docs/scripts/check_tech_docs.py`. Stop any running dev API first (it locks the build output).
