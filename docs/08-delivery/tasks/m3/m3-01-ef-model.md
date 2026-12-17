---
category: delivery
title: "M3-01 EF Core model and first migration"
status: in-progress
updated: 2026-12-17
related:
  - 04-architecture/data-model.md
  - 08-delivery/roadmap-tasks.md
id: M3-01
milestone: M3
feature: M3-FA
type: build
wave: 1
depends_on: []
model: haiku
owns: [api/Directory.Packages.props, api/.editorconfig, api/src/DreamyLearn.Api/DreamyLearn.Api.csproj, api/src/DreamyLearn.Api/Program.cs, api/src/DreamyLearn.Api/Data/, api/tests/DreamyLearn.Api.Tests/Data/, docs/04-architecture/data-model.md]
---

# M3-01 EF Core model and first migration

## Goal
Turn the [data model](../../../04-architecture/data-model.md) into EF Core entities, a `DreamyLearnDbContext` for PostgreSQL (snake_case tables and columns) and the first migration. No endpoint yet. Tests inspect the EF model, so they need no database.

## Files
| File | Purpose |
|---|---|
| `api/Directory.Packages.props` | add the four package versions below |
| `api/src/DreamyLearn.Api/DreamyLearn.Api.csproj` | package references |
| `api/.editorconfig` | marks generated migration code so analyzers skip it |
| `api/src/DreamyLearn.Api/Data/Entities/Accounts.cs` | `ParentAccount`, `ChildProfile`, `StaffUser` + enum `StaffRole` |
| `api/src/DreamyLearn.Api/Data/Entities/Content.cs` | `Island`, `Level`, `Lesson`, `LessonVersion`, `MediaAsset`, `Voice`, `CurriculumTag`, `LessonCurriculum` + enums |
| `api/src/DreamyLearn.Api/Data/Entities/Progress.cs` | `ProgressEvent`, `LessonProgress`, `Reward`, `ChildReward` + enum `ProgressEventType` |
| `api/src/DreamyLearn.Api/Data/DreamyLearnDbContext.cs` | DbSets and model configuration |
| `api/src/DreamyLearn.Api/Data/DesignTimeDbContextFactory.cs` | lets `dotnet ef` build the context |
| `api/src/DreamyLearn.Api/Data/Migrations/` | generated `InitialCreate` (do not hand-edit) |
| `api/src/DreamyLearn.Api/Program.cs` | register the context |
| `api/tests/DreamyLearn.Api.Tests/Data/ModelTests.cs` | model tests |
| `docs/04-architecture/data-model.md` | add `title jsonb` to `lesson`; bump `updated` |

## Steps
1. **Packages.** In `Directory.Packages.props` add `PackageVersion` entries: `Npgsql.EntityFrameworkCore.PostgreSQL` 10.0.4, `EFCore.NamingConventions` 10.0.1, `Microsoft.EntityFrameworkCore` 10.0.16, `Microsoft.EntityFrameworkCore.Design` 10.0.16. In the API `.csproj` add `PackageReference` for the first three, and for `Design`: `<PackageReference Include="Microsoft.EntityFrameworkCore.Design"><PrivateAssets>all</PrivateAssets><IncludeAssets>runtime; build; native; contentfiles; analyzers; buildtransitive</IncludeAssets></PackageReference>`.
2. **`api/.editorconfig`** (no `root = true`):
   ```
   [**/Data/Migrations/*.cs]
   generated_code = true
   dotnet_analyzer_diagnostic.severity = none
   ```
3. **Entities.** Plain `sealed class` with `public required` / `{ get; init; }` or `{ get; set; }` properties, `Guid` keys, nullable reference types honored, no underscores in member names (CA1707). Properties (name: type, `?` = nullable):
   - `ParentAccount`: Id: Guid, Email: string (stored lowercase), PasswordHash: string, UiLocale: string, ConsentAt: DateTimeOffset, CreatedAt: DateTimeOffset, Children: List\<ChildProfile\>.
   - `ChildProfile`: Id, ParentId: Guid, Nickname: string, AvatarId: string, BirthYear: int, UiLocale: string, VoiceEnId: Guid?, VoiceViId: Guid?, AutoVoice: bool, PicturePinHash: string?, CreatedAt.
   - `StaffUser`: Id, Email, PasswordHash, Role: StaffRole (`Admin`, `Author`, `Reviewer`).
   - `Island`: Id, Slug: string, Sort: int, Color: string, NameJson: string (jsonb `{en,vi}`), Status: IslandStatus (`Live`, `ComingSoon`), Levels: List\<Level\>.
   - `Level`: Id, IslandId, Sort, TitleJson: string, Lessons: List\<Lesson\>.
   - `Lesson`: Id, LevelId, Slug, Sort, TitleJson: string, CurrentPublishedVersion: int?, Versions: List\<LessonVersion\>.
   - `LessonVersion`: Id, LessonId, Version: int, ContentJson: string (jsonb), Status: LessonVersionStatus (`Draft`, `InReview`, `Published`, `Archived`), AuthorId: Guid?, ReviewerId: Guid?, ReviewNote: string?, PackUrl: string?, PackHash: string?, PublishedAt: DateTimeOffset?.
   - `MediaAsset`: Id, R2Key: string, Kind: MediaKind (`Image`, `Audio`), Locale: string?, VoiceId: Guid?, Bytes: long, DurationMs: int?.
   - `Voice`: Id, Name, Locale, Accent: string?, Kind: VoiceKind (`Human`, `Tts`), TtsProviderVoice: string?, SampleUrl: string?, Active: bool.
   - `CurriculumTag`: Id, Framework: string, Subject, GradeOrLevel, Code, DescriptionJson: string (jsonb).
   - `LessonCurriculum`: LessonId, CurriculumTagId (composite key).
   - `ProgressEvent`: Id: Guid (client-generated), ChildId, LessonId: Guid, LessonVersion: int, ActivityId: string?, Type: ProgressEventType (`Started`, `Answered`, `Completed`), PayloadJson: string (jsonb), OccurredAt, ReceivedAt: DateTimeOffset.
   - `LessonProgress`: ChildId, LessonId (composite key), BestStars: int, CompletedAt: DateTimeOffset?, Attempts: int.
   - `Reward`: Id, Slug, NameJson: string (jsonb), Image: string. `ChildReward`: ChildId, RewardId (composite key), EarnedAt.
4. **`DreamyLearnDbContext`** (`DbContextOptions<DreamyLearnDbContext>` constructor): one plural `DbSet` per entity (`ParentAccounts`, …). In `OnModelCreating` call `modelBuilder.HasPostgresExtension`-free configuration only: per entity `ToTable("<snake_case singular name from the data model>")` (e.g. `parent_account`, `lesson_version`, `progress_event`); enums `HasConversion<string>()`; every `*Json` property `HasColumnType("jsonb")`; max lengths (Email 320, Nickname 40, Slug 100); unique indexes on `ParentAccount.Email`, `StaffUser.Email`, `Island.Slug`, `Reward.Slug`, `(LevelId, Slug)` on `Lesson`, `(LessonId, Version)` on `LessonVersion`; index on `ProgressEvent (ChildId, ReceivedAt)`; `ProgressEvent.Id` `ValueGeneratedNever()`; foreign keys: `ChildProfile.ParentId` cascade delete (deleting a family deletes the children), `ProgressEvent.ChildId`, `LessonProgress.ChildId`, `ChildReward.ChildId` cascade; all other FKs restrict. In `Program.cs` do not call `UseSnakeCaseNamingConvention` twice: it goes on the options (step 6), not in `OnModelCreating`.
5. **`DesignTimeDbContextFactory`** implements `IDesignTimeDbContextFactory<DreamyLearnDbContext>`: builds options with `UseNpgsql("Host=localhost;Database=dreamylearn").UseSnakeCaseNamingConvention()` (no password: used only to generate migrations, never connects).
6. **`Program.cs`:** after `AddOpenApi()` add
   ```csharp
   var connectionString = builder.Configuration.GetConnectionString("Default")
       ?? (builder.Environment.IsDevelopment()
           ? "Host=localhost;Database=dreamylearn"
           : throw new InvalidOperationException("ConnectionStrings:Default is not configured."));
   builder.Services.AddDbContext<DreamyLearnDbContext>(options =>
       options.UseNpgsql(connectionString).UseSnakeCaseNamingConvention());
   ```
   (the context is not resolved by `/health`, so the health test needs no database).
7. **Migration:** `dotnet ef migrations add InitialCreate --project api/src/DreamyLearn.Api --output-dir Data/Migrations`. Commit the generated files unchanged.
8. **Docs:** in `data-model.md` add `title jsonb` to the `lesson` line and a one-line note "`lesson.title` feeds the public catalog"; bump `updated`.

## Tests to write (don't run; the feature's test gate runs them)
`ModelTests` builds the model with `new DreamyLearnDbContext(new DbContextOptionsBuilder<DreamyLearnDbContext>().UseNpgsql("Host=localhost").UseSnakeCaseNamingConvention().Options)` (no connection is opened) and inspects `context.Model`.
| Test file | Test name | Asserts |
|---|---|---|
| `Data/ModelTests.cs` | `TablesMatchTheDataModel` | the set of table names equals the 15 names in the data model (`parent_account`, `child_profile`, `staff_user`, `island`, `level`, `lesson`, `lesson_version`, `media_asset`, `voice`, `curriculum_tag`, `lesson_curriculum`, `progress_event`, `lesson_progress`, `reward`, `child_reward`) |
| | `ChildProfileStoresOnlyMinimalData` | the property names of `ChildProfile` equal exactly: Id, ParentId, Nickname, AvatarId, BirthYear, UiLocale, VoiceEnId, VoiceViId, AutoVoice, PicturePinHash, CreatedAt (a guard for the child-privacy rule) |
| | `EmailsAreUnique` | unique index exists on `ParentAccount.Email` and `StaffUser.Email` |
| | `ProgressEventIdIsClientGenerated` | `ProgressEvent.Id` has `ValueGenerated.Never` |
| | `JsonColumnsUseJsonb` | `LessonVersion.ContentJson` and `ProgressEvent.PayloadJson` column type is `jsonb` |
| | `DeletingAParentCascadesToChildren` | the `ChildProfile → ParentAccount` FK `DeleteBehavior` is `Cascade` |
| | `ColumnsAreSnakeCase` | the `ProgressEvent.ReceivedAt` column name is `received_at` |

## Static checks (run these, all must pass)
- `dotnet build api/DreamyLearn.slnx` → `0 Warning(s)` and `0 Error(s)`
- `dotnet ef migrations script --idempotent --project api/src/DreamyLearn.Api` → exit 0 and the output contains `CREATE TABLE parent_account` and `CREATE TABLE progress_event`
- `dotnet format api/DreamyLearn.slnx --verify-no-changes` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0 (docs only)
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
Endpoints, auth, refresh tokens (M3-02), seeding data, applying the migration to a database (M3-09 tests do), indexes beyond those listed.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
