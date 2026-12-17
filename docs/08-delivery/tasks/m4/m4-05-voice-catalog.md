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
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
