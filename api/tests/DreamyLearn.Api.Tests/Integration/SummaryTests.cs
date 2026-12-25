using System.Globalization;
using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Summary;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class SummaryTests(PostgresApiFactory factory)
{
    // Fixed past instant: stays clear of the server's clock and the future-skew clamp.
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task ReturnsTotalsForOwnChild()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _baseTime),
            ApiTestClient.CompletedEvent(ApiTestClient.SecondPublishedLessonSlug, 2, _baseTime));

        var summary = await GetSummaryAsync(parent, child.Id);

        var storedProgress = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.LessonProgresses.Where(progress => progress.ChildId == child.Id).ToListAsync());
        Assert.Equal(storedProgress.Count(progress => progress.CompletedAt is not null), summary.Totals.LessonsCompleted);
        Assert.Equal(storedProgress.Sum(progress => progress.BestStars), summary.Totals.Stars);
        Assert.Equal(storedProgress.Sum(progress => progress.Attempts), summary.Totals.Attempts);
        Assert.Equal(2, summary.Totals.LessonsCompleted);
        Assert.Equal(5, summary.Totals.Stars);
    }

    [Fact]
    public async Task ShowsPlayAfterLocalMidnight()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var localToday = DateTimeOffset.UtcNow.AddDays(1).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        using var sync = await parent.PostAsJsonAsync(
            "/sync",
            new { childId = child.Id, events = Array.Empty<object>(), playTime = new { sourceId = Guid.NewGuid(), today = localToday, days = new[] { new { date = localToday, seconds = 300 } } } },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, sync.StatusCode);

        using var response = await parent.GetAsync($"/children/{child.Id}/summary?today={localToday}", TestContext.Current.CancellationToken);

        var playDays = (await ApiTestClient.ReadAsync<SummaryResponse>(response)).PlayDays;
        Assert.Equal(28, playDays.Count);
        Assert.Equal(new PlayDayDto(localToday, 300, 0, 0), playDays[^1]);
    }

    [Fact]
    public async Task OtherParentsChildIsNotFound()
    {
        using var owner = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(owner, "Mia");
        using var stranger = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await stranger.GetAsync($"/children/{child.Id}/summary", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task RequiresLogin()
    {
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await anonymous.GetAsync(
            $"/children/{Guid.NewGuid()}/summary",
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task SkillsCountPublishedLessonsOnly()
    {
        var framework = $"it-fw-{Guid.NewGuid():N}";
        await AddTagToLessonsAsync(framework, ApiTestClient.PublishedLessonSlug, ApiTestClient.UnpublishedLessonSlug);
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        var summary = await GetSummaryAsync(parent, child.Id);

        var skill = Assert.Single(summary.Skills, skill => skill.Framework == framework);
        Assert.Equal(1, skill.LessonsTotal);
        Assert.Equal(0, skill.LessonsCompleted);
    }

    [Fact]
    public async Task ANewlyPublishedLessonCountsAtOnceAndAnArchivedOneNoMore()
    {
        var code = $"IT-{Guid.NewGuid():N}";
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var versions = $"/staff/lessons/{await LessonTestData.SeedLessonAsync(factory)}/versions";
        using var author = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        using var reviewer = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer));
        using var admin = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        using var created = await author.PostAsync(versions, null, TestContext.Current.CancellationToken);
        var content = new { curriculum = new[] { new { framework = "vn-gdpt-2018", level = "grade-1", code } } };
        using var edited = await author.PutAsJsonAsync($"{versions}/1", new { content }, TestContext.Current.CancellationToken);
        Assert.DoesNotContain((await GetSummaryAsync(parent, child.Id)).Skills, skill => skill.Code == code);

        await MoveAsync(author, versions, "in_review");
        await MoveAsync(reviewer, versions, "published");
        Assert.Contains((await GetSummaryAsync(parent, child.Id)).Skills, skill => skill.Code == code);

        await MoveAsync(admin, versions, "archived");
        Assert.DoesNotContain((await GetSummaryAsync(parent, child.Id)).Skills, skill => skill.Code == code);
    }

    private static async Task MoveAsync(HttpClient staff, string versions, string to)
    {
        using var response = await staff.PostAsJsonAsync($"{versions}/1/transition", new { to, note = (string?)null }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    private static async Task<SummaryResponse> GetSummaryAsync(HttpClient client, Guid childId)
    {
        using var response = await client.GetAsync($"/children/{childId}/summary", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        return await ApiTestClient.ReadAsync<SummaryResponse>(response);
    }

    private async Task AddTagToLessonsAsync(string framework, params string[] lessonSlugs)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();

        var tag = new CurriculumTag
        {
            Id = Guid.NewGuid(),
            Framework = framework,
            Subject = "math",
            GradeOrLevel = "1",
            Code = "T.1",
            DescriptionJson = "{\"en\":\"Test\",\"vi\":\"Thu\"}",
        };
        db.CurriculumTags.Add(tag);

        var lessons = await db.Lessons.Where(lesson => lessonSlugs.Contains(lesson.Slug)).ToListAsync();
        foreach (var lesson in lessons)
        {
            db.LessonCurriculums.Add(new LessonCurriculum { LessonId = lesson.Id, CurriculumTagId = tag.Id });
        }

        await db.SaveChangesAsync();
        factory.Services.GetRequiredService<LearningGoals>().Drop();
    }
}
