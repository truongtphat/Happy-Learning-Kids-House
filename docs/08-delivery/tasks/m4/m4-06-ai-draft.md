---
category: delivery
title: "M4-06 AI lesson draft (API, provider-agnostic)"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/content-workflow.md
  - 03-content/lesson-pack-format.md
  - 08-delivery/tasks/m4/m4-08-tts-generation.md
id: M4-06
milestone: M4
feature: M4-FF
type: build
wave: 9
depends_on: [M4-03, M4-08]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Drafting/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Drafting/, api/openapi/, packages/api-client/src/schema.d.ts]
---

# M4-06 AI lesson draft (API, provider-agnostic)

## Goal
An author sends an objective, island, level and activity types; the API asks an LLM for lesson JSON and returns it as a **draft for the editor**. The LLM client is an interface with a fake in tests; the real client needs the user's provider key (a later card). Use the `api-feature` skill. Nothing is saved or published here: the editor validates against `lesson-schema` and the author saves.

## Design decisions (do not change)
- `ILessonDrafter.DraftAsync(DraftRequest, CancellationToken) → Task<string>` returns raw model text. Default `UnconfiguredLessonDrafter` throws `DraftingNotConfiguredException` → endpoint 503 `drafting_not_configured` (same pattern as TTS).
- `POST /staff/lessons/draft` (`StaffAuthor`, which includes admin). Body `{ objective: {en, vi}?, island, level, activityTypes: string[1..5], topic: string ≤ 200 }`. `activityTypes` must be among the five template names, else 400 `invalid_activity_type`.
- `DraftPromptBuilder.Build(request)` (pure): system text says: output one JSON object only, schema v1 fields listed in `docs/03-content/lesson-pack-format.md`, EN and VI for every text, ages 6–8, calm kind wording, no shaming, original content only, no brands, no URLs, no image files (use `symbol` emoji). **The prompt never contains staff names, emails or any child data**; only request fields.
- `DraftResponseParser.Parse(text)` (pure): strips a ``` fence, parses a JSON object, rejects > 256 KB, rejects any string value containing `http://`, `https://` or `<` (400 `unsafe_content`), returns the JSON element. Not an object → 502 `bad_draft`.
- Response `{ content: <object>, note: "AI draft: review every text, translation and image." }`. Rate limit: 10 per staff per hour using the existing rate-limiter setup (check `Features/Hardening`); over → 429.
- Full schema validation stays in the editor (zod); do not re-implement it in C#.

## Files
| File | Purpose |
|---|---|
| `Features/Drafting/ILessonDrafter.cs`, `UnconfiguredLessonDrafter.cs`, `DraftingNotConfiguredException.cs` | interface + default |
| `Features/Drafting/DraftPromptBuilder.cs`, `DraftResponseParser.cs` | pure logic |
| `Features/Drafting/DraftingEndpoints.cs`, `DraftingRequests.cs` | `MapDraftingEndpoints()`, records + validator |
| `Program.cs` | register default drafter + `app.MapDraftingEndpoints();` |
| `api/tests/DreamyLearn.Api.Tests/Drafting/*.cs` | tests (fake drafter in the test project) |

## Steps
1. Pure builder and parser first, then request validator, then endpoint. No migration. `pnpm api:generate`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `DraftPromptBuilderTests` | contains objective, island, level and each type; contains no email or `@`; mentions EN and VI |
| `DraftResponseParserTests` | fenced and plain JSON parse; non-object, >256 KB, URL and `<` refused |
| Integration `DraftingEndpointTests` | default → 503 `drafting_not_configured`; fake drafter → 200 with content; reviewer 403; anonymous 401; bad type 400; 11th call 429 |

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Real provider client and key, the admin "Draft with AI" button, saving the draft, AI images.

## Report (filled in by the sub-agent)
**Summary:** `POST /staff/lessons/draft` built as a provider-agnostic slice. `ILessonDrafter` defaults to `UnconfiguredLessonDrafter` (503 `drafting_not_configured`). Pure `DraftPromptBuilder` and `DraftResponseParser` added, plus request validation, a 10-per-hour per-staff rate limit, and the OpenAPI/client regeneration. Tests written per the card table, not run.

**Files:** `api/src/DreamyLearn.Api/Features/Drafting/*` (ILessonDrafter, UnconfiguredLessonDrafter, DraftingNotConfiguredException, DraftPromptBuilder, DraftResponseParser, DraftingRequests, DraftingEndpoints, DraftingRateLimit), `api/src/DreamyLearn.Api/Program.cs` (drafter + rate limit registration, `MapDraftingEndpoints`), `api/tests/DreamyLearn.Api.Tests/Drafting/*` (DraftPromptBuilderTests, DraftResponseParserTests, DraftingEndpointTests, DraftingTestData, DraftingTestFakes), `api/openapi/DreamyLearn.Api.json`, `packages/api-client/src/schema.d.ts`.

**Static checks:**
- `dotnet build api/DreamyLearn.slnx`: 0 warnings, 0 errors (also `--no-incremental`)
- `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0
- `pnpm lint`: exit 0, 1 warning (pre-existing in kids `activities/shared/ItemPicture.tsx`, not touched)
- `pnpm format:check`: exit 0
- `check_docs.py`: OK (119 docs)

**Deviations:**
- Rate-limit policy lives in `Features/Drafting/DraftingRateLimit.cs` (registered in `Program.cs`), not `Features/Hardening/RateLimiting.cs`, which is outside `owns`. Partition key: staff id from the token, client IP when not signed in.
- Oversized model text (>256 KB) returns 502 `bad_draft`; `unsafe_content` (400) is only for URL or `<` markers.
- Shape errors (island, level, topic, activity count, objective) return 400 `invalid_request`; unknown activity names return 400 `invalid_activity_type`.
- Integration test for the fake drafter uses `WithWebHostBuilder(...ConfigureTestServices)` so `PostgresApiFactory` stays untouched (outside `owns`).
- Worktree needed `pnpm install --frozen-lockfile` before `pnpm api:generate` (environmental; lockfile unchanged).

**Notes:**
- `island` is validated only as non-empty text ≤ 40 chars, not against the five island ids; tighten in M4-07 or the editor if wanted.
- Objective `en`/`vi` are capped at 200 chars each (card gave no limit).
- Prompt lists the schema fields inline; if `docs/03-content/lesson-pack-format.md` changes, update `DraftPromptBuilder`.
