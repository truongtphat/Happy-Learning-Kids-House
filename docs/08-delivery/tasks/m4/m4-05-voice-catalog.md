---
category: delivery
title: "M4-05 Voice catalog management (API)"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/audio-and-voices.md
  - 04-architecture/data-model.md
  - 08-delivery/tasks/m4/m4-01-staff-auth.md
id: M4-05
milestone: M4
feature: M4-FB
type: build
wave: 2
depends_on: [M4-01]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Voices/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Voices/, api/openapi/, packages/api-client/src/schema.d.ts]
---

# M4-05 Voice catalog management (API)

## Goal
Admins manage the `voice` table (human or TTS voices per locale); other staff can read it. Use the `api-feature` skill.

## Design decisions (do not change)
- `GET /staff/voices` (`StaffOnly`): all voices, ordered by locale then name.
- `POST /staff/voices`, `PUT /staff/voices/{id}`, `DELETE /staff/voices/{id}` (`StaffAdmin`). Delete is a soft delete: `Active = false` (voices may be referenced by lessons and child profiles).
- Validation (pure validator): `name` 1–60 chars; `locale` is `en` or `vi`; `kind` is `human` or `tts`; a `tts` voice requires `ttsProviderVoice` (1–100 chars), a `human` voice must not have one; `accent` ≤ 40 chars; `sampleUrl` optional, must be an `https` URL ≤ 500 chars on the configured media host or null. Errors: 400 `invalid_voice`. Duplicate (locale, name) → 409 `voice_exists`. Unknown id → 404 `not_found`.
- Do not add unique indexes by migration: check for duplicates in the endpoint.

## Files
| File | Purpose |
|---|---|
| `Features/Voices/VoiceEndpoints.cs` | `MapVoiceEndpoints()` |
| `Features/Voices/VoiceRequests.cs` | records + validator |
| `Program.cs` | one line: `app.MapVoiceEndpoints();` |
| `api/tests/DreamyLearn.Api.Tests/Voices/*.cs` | tests |

## Steps
1. Validator first (pure). For the media host check, accept an `IsAllowedSampleHost(Uri)` delegate parameter in the validator so it stays pure; the endpoint passes a check against configuration key `Media:PublicHost` (when unset, `sampleUrl` must be null).
2. Endpoints, thin. Declare `.WithName/.Produces/.ProducesProblem`.
3. Wire in `Program.cs` after the lesson endpoints line (or after `MapStaffAuthEndpoints()` if M4-02 is not merged yet; merge one line each).
4. `pnpm api:generate`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `VoiceRequestsTests` | each rule above, tts/human combinations, non-https sample URL refused |
| Integration `VoiceFlowTests` | create, list, update, soft delete (row stays, `Active=false`), duplicate 409 |
| Integration `VoiceAuthorizationTests` | author/reviewer can list but get 403 on write; anonymous 401; parent token refused |

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Generating TTS audio (M4-08), uploading sample files (M4-04), admin screens.

## Report (filled in by the sub-agent)
- **Summary:** Staff voice catalog API: `GET /staff/voices` (StaffOnly), `POST`/`PUT`/`DELETE /staff/voices` (StaffAdmin). Pure validator (`VoiceRequestValidator.Validate` with an injected sample-host delegate), soft delete, duplicate check in the endpoint. Client regenerated.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Voices/VoiceEndpoints.cs`, `Features/Voices/VoiceRequests.cs`, `api/src/DreamyLearn.Api/Program.cs` (one `using` and one `MapVoiceEndpoints()` line), `api/tests/DreamyLearn.Api.Tests/Voices/VoiceRequestsTests.cs`, `VoiceFlowTests.cs`, `VoiceAuthorizationTests.cs`, `api/openapi/DreamyLearn.Api.json`, `packages/api-client/src/schema.d.ts`.
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` 0 warnings, 0 errors; `dotnet format api/DreamyLearn.slnx --verify-no-changes` exit 0; `pnpm lint` exit 0 (1 pre-existing warning in kids app, not this change); `pnpm format:check` exit 0; `check_docs.py` OK (107 docs). Tests written, not run.
- **Deviations from the card:** none in behavior. The validator returns the single code `invalid_voice` as the card specifies. Duplicate names are checked against all rows, including inactive ones, so a soft-deleted voice still blocks reuse of its (locale, name).
- **Notes for the next agent:** `sampleUrl` is only accepted when `Media:PublicHost` is configured (it is unset by default, so any sample URL is refused until config is set). The `ToEntity` mapping relies on the validator having run first.

### Pre-commit notes
- Branch was fast-forwarded to `milestone/m4` (`dc657ee`) before the work started; the worktree branch was previously at `main`.
