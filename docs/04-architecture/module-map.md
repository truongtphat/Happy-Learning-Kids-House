---
category: architecture
title: "Module map"
status: living
updated: 2026-12-25
related:
  - 04-architecture/overview.md
  - 07-engineering/coding-standards.md
---

# Module map

Which folder does what. `check_tech_docs.py` fails when a folder is missing here.

```mermaid
flowchart TB
  kids["apps/kids"] --> ui["packages/ui"]
  kids --> schema["packages/lesson-schema"]
  kids --> language["packages/language"]
  admin --> language
  schema --> language
  kids --> client["packages/api-client"]
  admin["apps/admin (Studio)"] --> ui
  admin --> schema
  admin --> client
  content["content"] --> schema
  content --> images["packages/image-pipeline"]
  api["api"] -. "OpenAPI, generated" .-> client
  landing["apps/landing"]
```

Apps never import each other. Packages never import an app.

`packages/language` is the one place that knows which languages exist. Its main entry has no dependencies, so the first screen can use it; `@dreamylearn/language/i18n` adds i18next and React. The API keeps its own list in `Features/Languages`, because its Docker build sees only `api/`; a test compares both.

## Kids app: `apps/kids/src/features/`
| Folder | What it does |
|---|---|
| `access` | Pass of a child, demo lessons, waiting and renewing, link a device |
| `activities` | Each question format's view, and what they share |
| `audio` | Chooses and plays a voice, falls back to text |
| `daily-play` | Counts play time per day |
| `art-corner` | Free drawing and coloring. `engine/` draws without React, `drawings/` keeps the drawings on this device, `desk/` is the drawing screen; loads only when opened |
| `eye-health` | Reminder to take a break |
| `island` | Levels and lessons of an island, prefetch |
| `lesson-player` | Runs a lesson: order, hints, stars, end screen |
| `metrics` | Anonymous totals, no child or account |
| `my-path` | Lessons a parent put in order |
| `next-lesson` | Which lesson comes next |
| `packs` | Loads, checks and keeps packs and scenes |
| `parent` | Parent area: account, children, dashboard, paths, settings |
| `preview` | `/preview` for the Studio: a lesson, a coloring picture on the drawing desk, or a scene behind a sample question. `use-report-layout.ts` tells the Studio where play area, card and Nunu are. Nothing is saved |
| `progress` | IndexedDB: events, results, settings, drawings |
| `rewards` | Stickers |
| `scene` | Backgrounds and friends behind a lesson |
| `sync` | Sends and receives progress |
| `time-limit` | Daily limit over all devices |
| `welcome` | First screen |
| `world-map` | Map with the islands |

## Studio: `apps/admin/src/features/`
| Folder | What it does |
|---|---|
| `dashboard` | What needs doing |
| `editor` | Edit a lesson |
| `lessons` | List, new lesson, versions, review and publishing. `review/` lists all texts with the right answers and compares with the published version |
| `media` | Pictures and recordings |
| `art-corner` | Coloring pictures and crayons, for admins only. `clean-lines.ts` turns a scan into see-through line art, `kit-draft.ts` holds the crayon limits, `unpublished-changes.ts` names what changes for children. Pictures save each change by itself, crayons are saved together |
| `preview` | The kids app inside the editor, and the drawing desk in its own window |
| `scenes` | Scenes behind lessons, for admins only. `list` is the page with all scenes, `editor` the scene editor, `use` chooses the scene of an island or lesson, `scenes-api.ts` has every call. Loaded only when opened |
| `inbox` | What waits for a decision: lessons in review and proposals, one view per kind in `kinds/`. Contributors follow their own work here |
| `ai-access` | Asking for access, deciding, guests, connecting AI tools (`/connect`), security log |
| `session` | Staff sign-in, second step, `usePasswordAgain` for sensitive actions |
| `voices` | Voices |

## API: `api/src/DreamyLearn.Api/Features/`
| Folder | What it does |
|---|---|
| `Access` | Passes, grown-up PIN, link codes, linked devices |
| `Account` | Download and delete an account |
| `AiAccess` | Who may work with an AI tool and on what: areas, state, guest keys, check word, main switch |
| `ArtCorner` | Coloring pictures and crayons of the Art corner, and publishing them |
| `Scenes` | Scenes behind lessons: one draft each, numbered versions, publishing and going back. `SceneUseEndpoints.cs` chooses the scene of an island or lesson. `SceneContentRules.cs` has the limits of `scene.ts`; both are tested with the same examples in `packages/lesson-schema/src/testing/scenes/` |
| `Auth` | Parent sign-in, tokens, slowdown of guessing, daily deletion of expired sessions, old requests and unused uploads |
| `Catalog` | Published islands, levels and lessons |
| `Children` | Child profiles and picture PIN |
| `Curriculum` | Learning goals: their list for the Studio, and the links from lessons |
| `AiSignIn` | Sign-in for AI tools: known tools, "Allow", connections, tokens for `/mcp` |
| `Drafting` | AI drafts (no provider connected) |
| `Hardening` | Rate limits, headers, CORS, error format |
| `Health` | `/health` |
| `Languages` | The list of languages, and reading `{ en, vi }` from the database |
| `Import` | `import-catalog`: repository → database. Fills the Art corner only when it is empty, and adds a scene only when its short name is new |
| `Lessons` | New lessons, versions, status changes, levels. `Checks/` judges the content without the database, `LessonReadiness.cs` adds goals and files; every way to review or publish asks it |
| `Mcp` | What AI tools call: `ToolGuard.cs` stands around every tool (limits, rights, our mistakes, numbers), `Tools/` has the tools (`Tools/Lessons/`: goals, levels, lessons, missing recordings; `LessonFinder.cs` decides what a person may read there; `Tools/Design/`: pictures, Art corner, scenes, ideas; `ProposalWriter.cs` turns arguments into a proposal), `Guides/` the texts they can read, also as MCP resources, with limits filled in by `GuideFacts.cs`, and three ready-made prompts, `Usage/` the numbers. `McpLoginCommand.cs` lists what their database login may do. Never uses types about families (tested) |
| `Media` | Upload and storage. `WaitingUploads.cs`: uploads that belong to their maker until something with them is accepted. `Uploads/`: one-time addresses for AI tools. `Pictures/`: draws an upload again in the size of its use, with the same rules as the Studio (`clean-lines.ts`, `remove-white.ts`) |
| `Metrics` | Anonymous totals |
| `Packs` | Builds packs and the catalog |
| `Paths` | Learning paths of parents |
| `Proposals` | The inbox for what AI tools make, except lessons. One class per kind in `Kinds/`; checks and creation are those of the Studio |
| `Rewards` | Rules for stickers |
| `StaffAuth` | Staff sign-in, roles, sessions, second step, password again for sensitive actions |
| `Summary` | Parent dashboard |
| `Sync` | Progress from devices |
| `Tts` | Sound from text (no provider connected) |
| `Voices` | Voices |

The database code is in `Data/` (context, entities, migrations).
