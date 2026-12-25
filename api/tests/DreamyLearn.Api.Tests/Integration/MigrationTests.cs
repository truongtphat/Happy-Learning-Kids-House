using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class MigrationTests(PostgresApiFactory factory)
{
    private const string BeforeGuards = "AddLessonVersionRowMark";
    private const string BeforeLearningRecord = "AddDatabaseGuards";

    private const string TwoLevels = """
        INSERT INTO island (id, slug, sort, color, name_json, status)
        VALUES ('00000000-0000-0000-0000-000000000001', 'math', 1, '#000000', '{{}}', 'Live');
        INSERT INTO level (id, island_id, sort, title_json)
        VALUES ('00000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001', 1, '{{}}'),
               ('00000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001', 2, '{{}}');
        """;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task DoubleGoalsAreMergedAndLessonsKeepThem()
    {
        await using var db = await DatabaseAtAsync(BeforeGuards);
        await db.Database.ExecuteSqlRawAsync(TwoLevels, Token);
        await db.Database.ExecuteSqlRawAsync(
            """
            INSERT INTO lesson (id, level_id, slug, sort, title_json)
            VALUES ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000011', 'both', 1, '{{}}'),
                   ('00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000011', 'second', 2, '{{}}');
            INSERT INTO curriculum_tag (id, framework, subject, grade_or_level, code, description_json)
            VALUES ('00000000-0000-0000-0000-000000000031', 'f', 'math', '1', 'same', '{{}}'),
                   ('00000000-0000-0000-0000-000000000032', 'f', 'math', '1', 'same', '{{}}'),
                   ('00000000-0000-0000-0000-000000000033', 'f', 'math', '1', 'other', '{{}}');
            INSERT INTO lesson_curriculum (lesson_id, curriculum_tag_id)
            VALUES ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000031'),
                   ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000032'),
                   ('00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000032'),
                   ('00000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000033');
            """,
            Token);

        await db.Database.MigrateAsync(Token);

        Assert.Equal(["other", "same"], await db.CurriculumTags.Select(tag => tag.Code).OrderBy(code => code).ToListAsync(Token));
        var goals = await (
            from link in db.LessonCurriculums
            join lesson in db.Lessons on link.LessonId equals lesson.Id
            join tag in db.CurriculumTags on link.CurriculumTagId equals tag.Id
            orderby lesson.Slug, tag.Code
            select lesson.Slug + " " + tag.Code)
            .ToListAsync(Token);
        Assert.Equal(["both same", "second other", "second same"], goals);
    }

    [Fact]
    public async Task DoubleLessonNamesStopTheMigrationAndAreListed()
    {
        await using var db = await DatabaseAtAsync(BeforeGuards);
        await db.Database.ExecuteSqlRawAsync(TwoLevels, Token);
        await db.Database.ExecuteSqlRawAsync(
            """
            INSERT INTO lesson (id, level_id, slug, sort, title_json)
            VALUES (gen_random_uuid(), '00000000-0000-0000-0000-000000000011', 'count-to-5', 1, '{{}}'),
                   (gen_random_uuid(), '00000000-0000-0000-0000-000000000012', 'count-to-5', 1, '{{}}');
            """,
            Token);

        var problem = await Assert.ThrowsAsync<PostgresException>(() => db.Database.MigrateAsync(Token));

        Assert.Contains("count-to-5", problem.MessageText, StringComparison.Ordinal);
        Assert.Equal(2, await db.Lessons.CountAsync(Token));
    }

    [Fact]
    public async Task LessonsPlayedBeforeTheRecordKeepTheirNumbers()
    {
        await using var db = await DatabaseAtAsync(BeforeLearningRecord);
        await db.Database.ExecuteSqlRawAsync(TwoLevels, Token);
        await db.Database.ExecuteSqlRawAsync(
            """
            INSERT INTO lesson (id, level_id, slug, sort, title_json)
            VALUES ('00000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000011', 'count', 1, '{{}}');
            INSERT INTO parent_account (id, consent_at, consent_version, created_at, email, password_hash, ui_locale)
            VALUES ('00000000-0000-0000-0000-000000000041', now(), '1', now(), 'parent@example.com', 'none', 'en');
            INSERT INTO child_profile (id, auto_voice, avatar_id, birth_year, created_at, nickname, parent_id, ui_locale)
            VALUES ('00000000-0000-0000-0000-000000000051', false, 'fox', 2019, now(), 'Mia', '00000000-0000-0000-0000-000000000041', 'en');
            INSERT INTO child_play_day (child_id, day, source_id, seconds, updated_at)
            VALUES ('00000000-0000-0000-0000-000000000051', '2026-01-01', gen_random_uuid(), 600, now());
            INSERT INTO progress_event (id, child_id, lesson_id, lesson_version, occurred_at, payload_json, received_at, type)
            SELECT gen_random_uuid(), '00000000-0000-0000-0000-000000000051', '00000000-0000-0000-0000-000000000021', 1, at::timestamptz, payload::jsonb, now(), type
            FROM (VALUES
                ('2026-01-01T09:00Z', '{{}}', 'Started'),
                ('2026-01-01T09:01Z', '{{"correct":false,"attempt":1}}', 'Answered'),
                ('2026-01-01T09:02Z', '{{"correct":true,"attempt":2}}', 'Answered'),
                ('2026-01-01T09:03Z', '{{"correct":true,"attempt":1}}', 'Answered'),
                ('2026-01-01T09:04Z', '{{"stars":2}}', 'Completed'),
                ('2026-01-02T09:00Z', '{{}}', 'Started')) AS played (at, payload, type);
            """,
            Token);

        await db.Database.MigrateAsync(Token);

        var practice = await db.LessonPractices.SingleAsync(Token);
        Assert.Equal((2, 2, 1), (practice.Visits, practice.Questions, practice.FirstTryCorrect));
        Assert.Null(practice.Seconds);
        Assert.Equal(new DateTimeOffset(2026, 1, 2, 9, 0, 0, TimeSpan.Zero), practice.LastPlayedAt);
        var day = await db.ChildPlayDays.SingleAsync(Token);
        Assert.Equal((600, 0, 0), (day.Seconds, day.ArtSeconds, day.Drawings));
        Assert.Equal(6, await db.ProgressEvents.CountAsync(Token));
    }

    private async Task<DreamyLearnDbContext> DatabaseAtAsync(string migration)
    {
        var connection = new NpgsqlConnectionStringBuilder(factory.ConnectionString) { Database = $"migration_{Guid.NewGuid():N}" };
        var db = new DreamyLearnDbContext(
            new DbContextOptionsBuilder<DreamyLearnDbContext>()
                .UseNpgsql(connection.ConnectionString)
                .UseSnakeCaseNamingConvention()
                .Options);
        // Creates the database, too; the container and everything in it is gone after the run.
        await db.GetService<IMigrator>().MigrateAsync(migration, Token);
        return db;
    }
}
