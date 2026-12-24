---
category: engineering
title: "Coding standards"
status: decided
updated: 2026-12-24
related:
  - 07-engineering/testing-and-refactoring.md
  - 04-architecture/tech-stack.md
---

# Coding standards

**Goal:** clean, modular, component-based, reusable code that any developer or AI agent can read and change safely.

## 1. Core principles
1. **Small, focused units.** A function does one thing; a component renders one concept; a file has one main export.
2. **Separate concerns.** UI renders, hooks/services hold logic, data access talks to storage/network. Don't mix them.
3. **Reuse, without over-abstracting.** Extract shared code when it is used a **second or third time**, not "just in case" (*rule of three*).
4. **Make the intent obvious.** Clear names and simple flow come first, comments second.
5. **Pure logic where possible.** Scoring, voice fallback, sync merging and similar rules are pure functions: easy to test and reuse.
6. **No dead code, no duplicate logic, no magic numbers.** Name the constant (`MAX_CHOICES = 4`).

## 2. Project structure: feature-first

Group code by **feature**, not by file type. Each feature owns its components, hooks, logic and tests.

```
apps/kids/src/
  app/                    # app shell, routing, providers
  features/
    world-map/
      components/         # IslandMarker.tsx, WorldMap.tsx
      hooks/              # useIslandProgress.ts
      world-map.logic.ts  # pure functions
      index.ts            # public API of the feature (only import from here)
    lesson-player/
      activities/         # ListenAndPick/, TapChoice/, DragMatch/ ...
      ...
    progress-sync/
  shared/                 # app-wide helpers used by 2+ features
```

```
api/src/DreamyLearn.Api/
  Features/
    Auth/                 # endpoints, request/response records, service, validators
    Sync/
    Lessons/
    Hardening/            # cross-cutting: errors, rate limits, headers
  Data/                   # EF Core context, entities, migrations
```

### Where reusable code lives
| Used by | Put it in |
|---|---|
| One feature | Inside that feature folder |
| Several features of one app | `apps/<app>/src/shared/` |
| Both apps (kids + admin) | `packages/ui` (components), `packages/lesson-schema` (types/validation), or a new `packages/<name>` |
| Several API features | The feature that owns it, or `Features/Hardening/` for errors and limits |

Features import each other only through their `index.ts` (frontend) or public service interface (backend), never deep internals.

## 3. Frontend (React + TypeScript)
- **Components:** function components, typed props (`type IslandMarkerProps = {...}`), one component per file, ideally < ~150 lines. Split when larger.
- **Presentational vs. logic:** components in `packages/ui` take props and render, with no data fetching. Data and side effects live in hooks (`useLessonPack`, `useSyncQueue`).
- **Composition over configuration:** prefer `children` and small composable parts over components with many boolean flags.
- **Activity templates** share one contract (`ActivityProps<TActivity>`), so the lesson player can render any template the same way.
- **No user-facing strings in code:** use i18n keys.
- **Languages live in one place:** `packages/language` (list, `Language`, `localize()`, `useLanguage()`), in the API `Features/Languages`. Everything else loops over the list.
- **Refused by checks:** comparing with `'en'`/`'vi'`, listing languages, or a type of them (ESLint), and `"vi"` elsewhere in the API (`NoFixedLanguageTests`). Naming one language as a rule about content is fine: "Language Island teaches English".
- **Styling:** Tailwind classes plus design tokens. No hard-coded colors.
- **State:** local state first; a small store with `useSyncExternalStore` when several screens share it. No state library so far ([why](../04-architecture/tech-stack.md#decided-not-in-use)).

## 4. Backend (.NET)
- **Vertical slices:** each feature has its endpoints (`MapSyncEndpoints`), request/response `record`s, a service and validation.
- **Endpoints stay thin:** validate, call a service, map the result. Business rules live in services or pure domain functions.
- **Dependency injection** through interfaces where there is a real seam (storage, TTS, email, clock), so tests can swap them.
- `async` all the way; pass `CancellationToken`.
- Nullable reference types on, warnings as errors, `dotnet format` clean.

## 5. Naming

**Rule:** a name says *what it is* or *what it does* without needing a comment. No unclear abbreviations (`btn`, `mgr`, `tmp`, `data2`).

| Thing | TypeScript | C# |
|---|---|---|
| Files | Components `PascalCase.tsx`; others `kebab-case.ts` | `PascalCase.cs` |
| Components / classes / types | `IslandMarker`, `LessonPack` | `LessonService`, `SyncRequest` |
| Functions / methods | `camelCase` verb: `calculateStars`, `resolveVoice` | `PascalCase` verb: `CalculateStars`, `ResolveVoiceAsync` |
| Variables | `camelCase` noun: `completedLessons` | `camelCase` locals, `_camelCase` private fields |
| Booleans | `is/has/can/should`: `isLocked`, `hasHumanVoice` | `IsLocked`, `HasHumanVoice` |
| Constants | `UPPER_SNAKE_CASE`: `MAX_PACK_SIZE_KB` | `PascalCase` `const`: `MaxPackSizeKb` |
| Hooks | `useXxx`: `useIslandProgress` | – |
| Event handlers | `handleXxx` inside, `onXxx` as a prop | – |
| Tests | `describe('resolveVoice')` + `it('falls back to text when no audio exists')` | `ResolveVoice_NoAudio_FallsBackToText` |

Domain words are used consistently everywhere: **island, level, lesson, activity, lesson pack, voice, child profile, parent, progress event, reward**. Use the same word in the UI, code, database and docs.

## 6. Comments

Comments are **rare, short and useful**. They explain **why**, not **what**. The code already shows *what*.

**Write a comment when:**
- The reason behind a decision is not obvious (a workaround, a business rule, a performance choice).
- The code implements a rule from the docs; link it.
- It is a public API of a shared package (one short line of TSDoc/XML doc).

**Do not comment:**
- Obvious code, or a restatement of the function name.
- Commented-out code (delete it; git keeps history).
- Change logs or author names.

```ts
// ❌ Bad: repeats the code
// loop over choices and check if correct
for (const choice of choices) { ... }

// ✅ Good: explains a non-obvious reason
// Max of stars, never sum: replaying a lesson must not inflate progress (see docs/04-architecture/data-model.md).
const bestStars = Math.max(localStars, serverStars);
```

```csharp
// ✅ Good: a one-line purpose on a shared public API
/// <summary>Picks the audio file to play using the child's voice choice and the fallback order.</summary>
public AudioFile? ResolveVoice(AudioSlot slot, VoicePreference preference) { ... }
```

TODOs must say what and why: `// TODO(m4): replace polling with background sync once the API exists`.

## 7. Tooling (enforced automatically)
| Area | Tool |
|---|---|
| TS formatting / linting | Prettier + ESLint (typescript-eslint, react-hooks, import order) |
| TS type safety | `strict: true`, no `any` without a reason comment |
| C# formatting / analysis | `.editorconfig`, `dotnet format`, .NET analyzers, warnings as errors |
| Pre-commit | lint + format on staged files |
| CI | lint → typecheck → tests → bundle-size check → build. A red CI blocks the merge |

## 8. Use the framework CLI for mechanical work
Generated or resolved output comes from the tool, not from tokens. Hand-write only domain logic.

| Task | Command |
|---|---|
| New .NET project, solution, test project | `dotnet new` (`web`, `xunit`, `sln`), then `dotnet sln add` |
| New React app or package | `pnpm create vite@<pinned version> <path> --template react-ts`, or `pnpm init` for plain packages |
| Add a dependency | `pnpm add [-D] <pkg>` / `dotnet add package <pkg> --version <v>` (with central package management this edits `Directory.Packages.props`); never type versions into `package.json` or `.csproj` by hand |
| EF Core migration | `dotnet ef migrations add <Name>`; never hand-write migration files |
| Generated clients | the OpenAPI generator script for `packages/api-client` |
| Tool config | `tsc --init`, `dotnet new editorconfig`, `lefthook install` and similar |

How to apply:
- **Pin the scaffolder version** in the card or script, and use flags so it never prompts.
- **Trim the output right away:** delete demo files (`App.css`, logos, counter) and align names, strict TS, nullable and folder layout with these standards.
- **Check the budgets afterwards:** a scaffold must not add dependencies that break the kids-app bundle budget.
- Cards name the exact command and what to delete, instead of asking an agent to write the same files by hand.

## 9. Code review checklist (people and AI agents)
- [ ] Is the name of every new file, function and variable clear without explanation?
- [ ] Does each unit do one thing? Could anything be split or reused?
- [ ] Is there duplicated logic that should move to `shared/` or a package?
- [ ] Are comments few, short and about *why*?
- [ ] Are tests added or updated (see [testing & refactoring](testing-and-refactoring.md))?
- [ ] Do all existing tests still pass?
- [ ] Are there no hard-coded strings or colors, and is the kids-app bundle still within budget?
- [ ] Was boilerplate, a dependency or a migration made with the framework CLI, not typed by hand?
