---
category: delivery
title: "M4-02 Lesson list, versions and statuses (API)"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/content-workflow.md
  - 04-architecture/data-model.md
  - 08-delivery/tasks/m4/m4-01-staff-auth.md
id: M4-02
milestone: M4
feature: M4-FB
type: build
wave: 2
depends_on: [M4-01]
model: haiku
owns: [api/src/DreamyLearn.Api/Features/Lessons/, api/src/DreamyLearn.Api/Program.cs, api/tests/DreamyLearn.Api.Tests/Lessons/, api/openapi/, packages/api-client/src/schema.d.ts]
---

# M4-02 Lesson list, versions and statuses (API)

## Goal
Staff can list lessons, create a draft version, edit its content, and move it through `draft → in_review → published → archived`. Use the `api-feature` skill. Publishing (pack build) is M4-09: here `published` only changes the status.

## Design decisions (do not change)
- Endpoints (all under `/staff/lessons`, group `RequireAuthorization(StaffPolicies.StaffOnly)`):
  - `GET /staff/lessons` list (id, slug, title, level, `currentPublishedVersion`, latest version number and status), max 200 rows.
  - `GET /staff/lessons/{lessonId}` lessons with all versions (no `ContentJson`).
  - `GET /staff/lessons/{lessonId}/versions/{version}` one version with `ContentJson`.
  - `POST /staff/lessons/{lessonId}/versions` (`StaffAuthor`): new draft; copies the content of the latest version, or `{}` if none; `Version` = max + 1; `AuthorId` = caller.
  - `PUT /staff/lessons/{lessonId}/versions/{version}` (`StaffAuthor`): replace `ContentJson`; only while `Draft`; admin or the version's author only.
  - `POST .../versions/{version}/transition` body `{ "to": "in_review|published|archived|draft", "note": "…" }`.
- Transition rules (pure function `LessonTransitions.Allowed(from, to, role, isAuthor)`):
  - `draft→in_review`: author (own) or admin. `in_review→draft` (request changes, note required): reviewer or admin. `in_review→published`: reviewer or admin, sets `ReviewerId`, `PublishedAt`, and `Lesson.CurrentPublishedVersion`. `published→archived`: admin. Everything else is refused with 409 `invalid_transition`.
  - A reviewer cannot publish a version they authored (`reviewer_is_author`, 409), except admin.
- `ContentJson` is stored as sent but must be valid JSON object ≤ 256 KB (`invalid_content`, 400). Full lesson-schema validation arrives with the editor (M4-03).
- Lesson not found → 404 `not_found`.

## Files
| File | Purpose |
|---|---|
| `Features/Lessons/LessonEndpoints.cs` | `MapLessonEndpoints()` |
| `Features/Lessons/LessonRequests.cs` | records + validator |
| `Features/Lessons/LessonTransitions.cs` | pure transition rules |
| `Program.cs` | one line: `app.MapLessonEndpoints();` |
| `api/tests/DreamyLearn.Api.Tests/Lessons/*.cs` | tests |

## Steps
1. Write `LessonTransitions` and the request validator first (pure, no database).
2. Endpoints, thin, using `DreamyLearnDbContext`; `GetStaffId()` and `GetStaffRole()` from `ClaimsPrincipalExtensions`. Declare `.WithName/.Produces/.ProducesProblem` on each.
3. Wire in `Program.cs` after `MapStaffAuthEndpoints()`. No migration is needed (tables exist).
4. `pnpm api:generate`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `LessonTransitionsTests` | every row of the rules above, including author-only submit, reviewer cannot publish own version, refused paths |
| `LessonRequestsTests` | content must be a JSON object, > 256 KB refused, note required on `in_review→draft` |
| Integration `LessonFlowTests` | create draft → edit → submit → publish sets `CurrentPublishedVersion`; PUT on a non-draft is 409; second draft copies the latest content |
| Integration `LessonAuthorizationTests` | anonymous 401; a parent token 401/403; reviewer cannot `POST` a version or `PUT`; author cannot publish |

## Static checks
- `dotnet build api/DreamyLearn.slnx` → 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Schema validation of lesson content, pack building, preview, creating lessons or levels (the catalog import creates them).

## Report (filled in by the sub-agent)
- **Summary:** Lesson list, detail, version read, create draft, content edit (draft only) and status transition endpoints under `/staff/lessons`, with the pure transition rules and request validator. Tests written, not run (gate).
- **Files changed:** `api/src/DreamyLearn.Api/Features/Lessons/` (LessonEndpoints, LessonRequests, LessonTransitions, LessonResponses); `api/src/DreamyLearn.Api/Program.cs` (one line); `api/tests/DreamyLearn.Api.Tests/Lessons/` (LessonTransitionsTests, LessonRequestsTests, LessonFlowTests, LessonAuthorizationTests, LessonTestData); `api/openapi/DreamyLearn.Api.json` and `packages/api-client/src/schema.d.ts` (regenerated, additions only).
- **Static checks + results:** `dotnet build api/DreamyLearn.slnx` 0 warnings, 0 errors · `dotnet format api/DreamyLearn.slnx --verify-no-changes` exit 0 · `pnpm api:generate` OK · `pnpm lint` 0 errors (1 pre-existing react-refresh warning in the kids app, not in this change) · `pnpm format:check` OK · `check_docs.py` OK (107 docs).
- **Deviations from the card:**
  - Added `Features/Lessons/LessonResponses.cs` (response records and mapper), not in the Files table.
  - `LessonTransitions.Allowed(...)` returns `LessonTransitionDecision` (`Allowed`, `InvalidTransition`, `ReviewerIsAuthor`) instead of a bool, so `reviewer_is_author` can be reported separately.
  - PUT body is `{ "content": { ... } }` (wrapper record `LessonVersionContentRequest`).
  - Unknown transition target returns 400 `invalid_status`; a `to: "draft"` without a note returns 400 `note_required`; a note over 2000 chars returns 400 `note_too_long`.
  - Errors: 404 `not_found`, 403 `not_version_author` (non-admin PUT on another author's draft), 409 `not_draft`, 409 `version_conflict` (unique race on create).
- **Notes for the next agent:**
  - Archiving (`published→archived`) does not clear `Lesson.CurrentPublishedVersion`; decide in M4-09 or the editor card.
  - Any transition that carries a `note` stores it as `ReviewNote`.
  - Detail endpoint loads version rows including `ContentJson` but does not return it.
  - A fresh worktree needs `pnpm install --frozen-lockfile` before `pnpm api:generate`.
  - Gate M4-TB runs the integration tests (needs Docker).
