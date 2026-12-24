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
        await using var db = await DatabaseBeforeGuardsAsync();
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
        await using var db = await DatabaseBeforeGuardsAsync();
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

    private async Task<DreamyLearnDbContext> DatabaseBeforeGuardsAsync()
    {
        var connection = new NpgsqlConnectionStringBuilder(factory.ConnectionString) { Database = $"migration_{Guid.NewGuid():N}" };
        var db = new DreamyLearnDbContext(
            new DbContextOptionsBuilder<DreamyLearnDbContext>()
                .UseNpgsql(connection.ConnectionString)
                .UseSnakeCaseNamingConvention()
                .Options);
        // Creates the database, too; the container and everything in it is gone after the run.
        await db.GetService<IMigrator>().MigrateAsync(BeforeGuards, Token);
        return db;
    }
}
