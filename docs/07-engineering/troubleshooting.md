---
category: engineering
title: "Troubleshooting"
status: living
updated: 2026-12-25
related:
  - 04-architecture/infrastructure.md
  - 04-architecture/system-flows.md
  - 07-engineering/testing-and-refactoring.md
---

# Troubleshooting

Something does not work: look here first. Codes are what the API returns in `errors`; search the code for them. After solving a new problem, add a row.

## API answers
| Code | Meaning | What to do |
|---|---|---|
| `refresh_superseded` | Another tab refreshed the session a moment ago | Nothing, the app tries again |
| `invalid_credentials` | Wrong password, or the session has ended | Sign in again. Ends for all tabs when a used token came back ([why](../04-architecture/system-flows.md#sign-in-and-sessions)) |
| `too_many_tries` | At least five wrong passwords | Wait 1 to 15 minutes, see `Retry-After` |
| `device_unlinked` | An adult removed this device | Link it again |
| `unknown_lesson` | The device played a lesson the database does not know | Run `import-catalog`; the packs are newer than the database |
| `id_conflict` | An event id belongs to another child | Not expected; look for copied local data |
| `sync_conflict` | Two devices wrote at the same time, twice | Nothing, it is sent again |
| `missing_media` | A picture or sound of the lesson is not uploaded | The answer lists the files |
| `pack_too_large` | More than 800 KB | Smaller pictures |
| `not_draft`, `version_conflict` | Someone changed the version | Load it again |
| `lesson_place_mismatch` | `lessonId`, `island`, `level` or `contentLanguage` in the content differ from the level of the lesson | Put the old values back; [the level decides](../03-content/bilingual-model.md#who-decides-the-language) |
| `invalid_title` | A title is missing, longer than 80 characters, has a line break, `<`, a link or an unusual character | Correct the title |
| `invalid_content` | Double or unknown fields, odd numbers, hidden characters, or too large | `problems` in the answer names each place |
| `lesson_not_ready` | The lesson breaks a rule for review | `problems` in the answer names each place and rule (`LessonProblem.cs` has all) |
| `changed_since`, `content_hash_needed` | Publishing must name the content that was shown (`contentHash`), and it has changed | Load it again, look, publish |
| `admin_needed` | An AI tool or a contributor worked on this lesson | An admin publishes it |
| `slug_taken`, `invalid_slug` | The chosen name exists, also in the archive, or is not possible | Another name: lowercase letters, digits, hyphens |
| `newer_state` | The scene, crayons or levels changed since this proposal was made | Look at both; accepting again with `evenIfNewer` takes it anyway |
| `proposal_not_open`, `proposal_not_ready` | It was decided already, or breaks a rule now | `problems` in the answer names each place |
| `level_has_lessons` | Published lessons carry the number of their level | Only empty levels change places |
| `reviewer_is_author` | Nobody publishes their own work, except an admin | Ask another reviewer |

## Symptoms
| What you see | Likely cause |
|---|---|
| A lesson published in the Studio is not in the kids app | [Not connected yet](../04-architecture/infrastructure.md#built-and-planned) |
| A changed lesson still shows the old text | Version not raised in `catalog.json`; packs are kept for ever by version |
| Progress is missing on the parent page | Not synced yet: offline, signed out, or waiting after a failure (up to 10 min) |
| Every API call fails in the browser, `/health` works | `VITE_API_URL` missing **during the build**, or `Cors__AllowedOrigins` |
| Preview in the Studio stays empty | `VITE_ADMIN_ORIGIN` or `VITE_KIDS_ORIGIN`, exact address without `/` at the end |
| Sound or AI draft: 503 | No provider connected |
| `dotnet ef` uses the wrong database | It ignores `ConnectionStrings__Default`; give `--connection` |
| "This lesson needs the newest app" does not go away after "Update" | The new app is not released yet, but the lesson is. Release the app first, then the lesson |
| Test "the API has the current list of question formats" fails | `pnpm --filter @dreamylearn/lesson-schema build`, then commit `activity-types.json` |
| Dragging places nothing, tapping works | The dragged element lies under the pointer and is found instead of the target; it needs `pointer-events: none` while it moves. jsdom cannot show this: `e2e/drag.spec.ts` uses real pointers |
| AI tools get `try_again_later` or `internal_error` for everything; the log says `42501` | The database login of AI tools has no right to a table: run `prepare-mcp-login`. A new table must be named in `McpLoginCommand.cs` first |
| API tests fail at once | Docker is not running |
| API build fails, file in use | A development API is still running |
| Old app version after a release | The service worker updates at the next start; close all tabs once |

## Where to look
| Part | Place |
|---|---|
| API | Container log; `/health` |
| Kids app | Browser tools → Application → IndexedDB `dreamylearn`, Cache Storage `dl-packs-v1` |
| Failed browser test | `pnpm --filter kids e2e:report` |
| Slow query | `EXPLAIN (ANALYZE, BUFFERS)`, then the [rules](../04-architecture/database-design.md) |
