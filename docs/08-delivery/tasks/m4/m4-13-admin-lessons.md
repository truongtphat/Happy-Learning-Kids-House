---
category: delivery
title: "M4-13 Admin lesson list and version workflow"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/content-workflow.md
  - 08-delivery/tasks/m4/m4-02-lesson-versions.md
  - 08-delivery/tasks/m4/m4-12-admin-shell.md
id: M4-13
milestone: M4
feature: M4-FC
type: build
wave: 4
depends_on: [M4-12, M4-02]
model: haiku
owns: [apps/admin/src/features/lessons/, apps/admin/src/app/routes.tsx, apps/admin/src/locales/]
---

# M4-13 Admin lesson list and version workflow

## Goal
Staff see all lessons, open one to see its versions, create a draft, and move a version through the review statuses. Editing the content itself is M4-03; here the version screen shows the content as read-only formatted JSON plus a raw JSON textarea for drafts (replaced by the editor later).

## Design decisions (do not change)
- Routes (added to `routes.tsx`, inside `RequireStaff`): `/lessons` list, `/lessons/:lessonId` versions, `/lessons/:lessonId/versions/:version` detail.
- Server rules are the authority (`LessonTransitions`); the UI only offers buttons the role could use: author: "Submit for review" on own draft; reviewer/admin: "Approve and publish", "Request changes" (note required, textarea); admin: "Archive". A 409 shows the mapped error.
- Data through TanStack Query? **No**: admin has no query library; use small hooks (`useLessons`, `useLesson`, `useVersion`) with `useEffect` + state and the shared `withSession`. Do not add dependencies.
- Status badges use icon + text (not color alone). Statuses shown with i18n labels `lessons.status.draft|in_review|published|archived`.
- Raw JSON editor: parse on save, show `lessons.invalidJson` on error, send `{ content }` via `PUT`; only enabled for drafts the caller may edit.

## Files
| File | Purpose |
|---|---|
| `features/lessons/lessons-api.ts` | typed calls to `/staff/lessons*` using `getApiClient()` and `withSession` |
| `features/lessons/lesson-actions.ts` (+ test) | pure `availableActions(role, status, isAuthor)` mirroring the server rules |
| `features/lessons/LessonListScreen.tsx` (+ test) | table: title, level, published version, latest status |
| `features/lessons/LessonDetailScreen.tsx` (+ test) | versions list, "New draft" button |
| `features/lessons/VersionScreen.tsx` (+ test) | content view/raw editor, action buttons, note field |
| `features/lessons/StatusBadge.tsx` | icon + label |
| `app/routes.tsx` | three route entries |
| `locales/en.json`, `vi.json` | `lessons.*` keys |

## Steps
1. Read `api/openapi/DreamyLearn.Api.json` section `/staff/lessons` for exact shapes; use the generated types.
2. Pure `availableActions` first, mirroring `Features/Lessons/LessonTransitions.cs` and the endpoint rules in [M4-02](m4-02-lesson-versions.md).
3. Hooks, then screens. Every string through `t()`; add EN and VI in the same change.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `lesson-actions.test.ts` | the same matrix as `LessonTransitionsTests` (author/reviewer/admin × statuses; reviewer cannot publish own version) |
| `LessonListScreen.test.tsx` | renders rows from a fake API, empty state, error state |
| `LessonDetailScreen.test.tsx` | lists versions; "New draft" calls the API and navigates |
| `VersionScreen.test.tsx` | shows only allowed buttons per role; request-changes requires a note; invalid JSON blocked |

## Static checks
- `pnpm --filter admin typecheck` · `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → all pass

## Out of scope
The structured editor (M4-03), preview (M4-07), AI draft (M4-06), pack publishing (M4-09), lesson creation.

## Report (filled in by the sub-agent)
- **Summary:** Staff lesson list, lesson detail (versions, "New draft"), and version screen (read-only JSON or draft textarea, role-based transition buttons, note for request-changes). Pure `availableActions` mirrors `LessonTransitions`. Tests written, not run (gate).
- **Files changed:** `apps/admin/src/features/lessons/` (lesson-actions(.test).ts, lesson-hooks.ts, lesson-title.ts, lessons-api.ts, StatusBadge.tsx, LessonListScreen(.test).tsx, LessonDetailScreen(.test).tsx, VersionScreen(.test).tsx); `apps/admin/src/app/routes.tsx` (three routes under `RequireStaff`); `apps/admin/src/locales/en.json`, `vi.json` (`lessons.*`).
- **Static checks + results:** `pnpm --filter admin typecheck` OK · `pnpm lint` 0 errors (1 pre-existing react-refresh warning in `apps/kids` ItemPicture.tsx) · `pnpm format:check` OK · `check_docs.py` OK (111 docs).
- **Deviations from the card:**
  - No "Lessons" entry in `apps/admin/src/app/AppLayout.tsx` `NAV_ITEMS` (file is outside `owns`). The screens are reachable only by URL `/lessons` until that entry is added.
  - The caller's staff id (needed for `isAuthor`) is not in the session, which stores only the role. `lessons-api.ts` calls `GET /staff/me` once per version screen. The session file is unchanged.
  - Lesson error codes (`invalid_transition`, `reviewer_is_author`, `not_draft`, `note_required`, ...) are mapped in `lessons-api.ts`. The shared `describeApiError` only knows auth codes, and `shared/` is outside `owns`.
  - The version screen shows the textarea only for drafts the caller may edit; other versions get the read-only `<pre>` only.
- **Notes for the next agent:**
  - The list shows `levelId` raw: the list response has no level name.
  - Request-changes and the other transitions send `note` as `null` unless the note is given; approve/publish/archive never send a note.
  - Once the editor (M4-03) lands, replace the raw JSON textarea in `VersionScreen.tsx`.
