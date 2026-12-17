---
category: delivery
title: "M4-08 TTS generation service (API, provider-agnostic)"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/audio-and-voices.md
  - 03-content/lesson-pack-format.md
  - 08-delivery/tasks/m4/m4-04-media-upload.md
  - 08-delivery/tasks/m4/m4-05-voice-catalog.md
id: M4-08
milestone: M4
feature: M4-FE
type: build
wave: 6
depends_on: [M4-04, M4-05, M4-02]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Tts/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Tts/, api/openapi/, packages/api-client/src/schema.d.ts]
---

# M4-08 TTS generation service (API, provider-agnostic)

## Goal
For a lesson version, find every spoken text that lacks audio for an active TTS voice, generate it, store it, and record it. The real speech provider (Azure or Google) and the Opus encoder (ffmpeg) are **interfaces here with fakes in tests**; the real implementations are a later card because they need a provider key from the user ([M3-10](../m3/m3-10-accounts.md) style account step). Use the `api-feature` skill.

## Design decisions (do not change)
- Spoken texts of a version (pure `TtsPlanner.Plan(contentJson, voices)`): for each activity: `prompt` (slot `prompt`), and for `listen-and-pick` the `targetCaption` (slot `target`). Per locale (`en`, `vi`) use the text of that locale, skipping a locale whose text is missing. Per active voice of kind `tts` whose locale matches. Result: list of `TtsJob { ActivityId, Slot, Locale, VoiceId, Text, Key }`.
- Deterministic key (idempotent): `media/audio/tts/{versionId}/{activityId}.{slot}.{locale}.{voiceId}.{textHash8}.opus` where `textHash8` is the first 8 hex chars of SHA-256 of the text. A job whose key already exists in `media_asset` is skipped, so an edited text generates new audio and unchanged text costs nothing.
- Interfaces: `ITextToSpeech.SynthesizeAsync(string text, Voice voice, CancellationToken) → Task<byte[]>` (raw WAV/PCM from the provider) and `IAudioEncoder.ToOpusAsync(byte[] audio, CancellationToken) → Task<byte[]>`. Register `UnconfiguredTextToSpeech` (throws `TtsNotConfiguredException`) as the default; the endpoint maps it to 503 `tts_not_configured`.
- `TtsGenerator.GenerateAsync(versionId)`: plans, skips existing, synthesizes each job one at a time (max 50 jobs per call, else 400 `too_many_jobs`), encodes, saves through `IMediaStorage` (from M4-04), inserts a `MediaAsset` (`Kind=Audio`, `Locale`, `VoiceId`, `Bytes`). Returns `{ generated, skipped, failed: [{key, code}] }`. One failure does not stop the others.
- Text is sent to the provider **only for lesson content**: never any child data (none exists in lesson content; add a comment-free guard: the planner only reads prompt and caption fields).
- Endpoints: `POST /staff/lessons/{lessonId}/versions/{version}/tts` (`StaffReviewer`, which includes admin) runs the generator; `GET .../tts/plan` (`StaffOnly`) returns the planned jobs with `exists: bool` and no text longer than 300 chars (truncate).
- No background queue yet (the job runs inside the request, max 50 jobs). The DB-backed queue comes with the pack builder (M4-09) if needed.

## Files
| File | Purpose |
|---|---|
| `Features/Tts/TtsPlanner.cs` | pure planner |
| `Features/Tts/ITextToSpeech.cs`, `IAudioEncoder.cs`, `UnconfiguredTextToSpeech.cs`, `PassthroughAudioEncoder.cs` | interfaces + defaults (the passthrough encoder returns its input; ffmpeg arrives later) |
| `Features/Tts/TtsGenerator.cs` | orchestration |
| `Features/Tts/TtsEndpoints.cs` | `MapTtsEndpoints()` |
| `Program.cs` | register services + one line `app.MapTtsEndpoints();` |
| `api/tests/DreamyLearn.Api.Tests/Tts/*.cs` | tests (fakes live in the test project) |

## Steps
1. `TtsPlanner` first (pure), then generator against the interfaces, then endpoints.
2. No migration. `pnpm api:generate`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `TtsPlannerTests` | prompts and captions per locale and voice; skips missing VI text; ignores human and inactive voices and other locales; key changes when text changes |
| Integration `TtsGeneratorTests` (fake TTS + fake encoder + local storage) | generates assets, second run skips all, one failing job is reported while others succeed |
| Integration `TtsEndpointTests` | 503 `tts_not_configured` with the default service; author gets 403; plan endpoint lists jobs with `exists` |

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Real Azure/Google client, ffmpeg encoder, secrets for the provider, admin screen, writing the keys back into the lesson content (the pack builder maps audio by key in M4-09).

## Report (filled in by the sub-agent)
- **Summary:** TTS planner, generator and staff endpoints built against `ITextToSpeech` and `IAudioEncoder`. Defaults are `UnconfiguredTextToSpeech` (503 `tts_not_configured`) and `PassthroughAudioEncoder`. Tests are written, not run.
- **Files changed:** `api/src/DreamyLearn.Api/Features/Tts/` (TtsPlanner, ITextToSpeech, IAudioEncoder, UnconfiguredTextToSpeech, PassthroughAudioEncoder, TtsGenerator, TtsEndpoints); `api/src/DreamyLearn.Api/Program.cs` (3 service registrations, `app.MapTtsEndpoints()`); `api/tests/DreamyLearn.Api.Tests/Tts/` (TtsPlannerTests, TtsGeneratorTests, TtsEndpointTests, TtsTestFakes, TtsTestData); `api/openapi/DreamyLearn.Api.json` and `packages/api-client/src/schema.d.ts` (regenerated, only the two `/tts` paths added).
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx`: 0 warnings, 0 errors. `dotnet format api/DreamyLearn.slnx --verify-no-changes`: exit 0. `pnpm lint`: 0 errors (1 pre-existing warning in `apps/kids/.../ItemPicture.tsx`, an M2 follow-up). `pnpm format:check`: pass. `check_docs.py`: see below.
- **Deviations from the card:**
  - `TtsPlanner.Plan` takes `(Guid versionId, contentJson, voices)`. The key needs the version id, so the card's two-argument form could not build the key.
  - `TtsGenerator` takes the `LessonVersion` entity (`PlanAsync(version)`, `GenerateAsync(version)`), not a bare id. The endpoint does the 404 lookup, so the generator does not need a not-found path.
  - The 50-job limit counts pending jobs (planned minus already stored), not the whole plan. Over the limit it throws `TtsTooManyJobsException`, which the endpoint maps to 400 `too_many_jobs`.
  - `TtsNotConfiguredException` propagates out of the generator instead of being counted as a failure, so the endpoint returns 503 rather than 200 with every job failed.
  - Failed jobs use code `generation_failed`. Storage is `audio/ogg` content type.
  - Test fakes and the test-data helper sit in the `Tts/` test folder, as the card allows.
- **Notes for the next agent:**
  - Voices are shared across the postgres collection, so the generator and endpoint tests assert by key and by the version's own assets, not by absolute counts.
  - The plan endpoint truncates text to 300 chars; the generator always sends the full text.
  - No migration was needed. `MediaAsset` has no `created_at`, which the M4 handoff already lists as open.
  - The Passthrough encoder stores raw WAV under an `.opus` key until ffmpeg lands.
  - Not run (per card): the test gate runs `dotnet test` for the Tts tests.
