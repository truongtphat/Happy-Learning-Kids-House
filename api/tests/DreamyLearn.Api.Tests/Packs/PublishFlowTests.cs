using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Packs;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class PublishFlowTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task PublishBuildsThePackAndListsTheLessonInTheCatalog()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var slug = await SlugAsync(lessonId);
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(rooted, author);
        using var reviewerClient = await StaffTestAccounts.SignInAsync(rooted, reviewer);
        await CreateDraftAsync(authorClient, lessonId, "{}");
        await SubmitAsync(authorClient, lessonId);

        using var published = await reviewerClient.PostAsJsonAsync(VersionPath(lessonId, "1/transition"), new { to = "published", note = "Good." }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
        var version = await VersionRowAsync(factory, lessonId);
        Assert.Equal($"packs/{slug}/v1/manifest.json", version.PackUrl);
        Assert.False(string.IsNullOrEmpty(version.PackHash));
        Assert.Equal(1, await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));
        var catalog = await File.ReadAllTextAsync(Path.Combine(root.Path, "packs", "catalog.json"), TestContext.Current.CancellationToken);
        Assert.Contains(slug, catalog);
    }

    [Fact]
    public async Task FailedBuildLeavesTheVersionInReview()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(rooted, author);
        using var reviewerClient = await StaffTestAccounts.SignInAsync(rooted, reviewer);
        await CreateDraftAsync(authorClient, lessonId, PackTestData.ContentWithImage("unknown-picture.webp"));
        await SubmitAsync(authorClient, lessonId);

        using var published = await reviewerClient.PostAsJsonAsync(VersionPath(lessonId, "1/transition"), new { to = "published", note = "Check." }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Conflict, published.StatusCode);
        Assert.Contains("missing_media", await ApiTestClient.ErrorCodesAsync(published));
        var version = await VersionRowAsync(factory, lessonId);
        Assert.Equal(LessonVersionStatus.InReview, version.Status);
        Assert.Null(version.PackUrl);
        Assert.Null(await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));
    }

    [Fact]
    public async Task ArchivingTheCurrentVersionRollsBackToThePreviousOne()
    {
        using var root = new TempMediaRoot();
        using var rooted = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var adminClient = await StaffTestAccounts.SignInAsync(rooted, admin);
        await CreateDraftAsync(adminClient, lessonId, "{}");
        await SubmitAsync(adminClient, lessonId);
        using var firstPublish = await adminClient.PostAsJsonAsync(VersionPath(lessonId, "1/transition"), new { to = "published", note = (string?)null }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, firstPublish.StatusCode);
        using var secondDraft = await adminClient.PostAsync($"/staff/lessons/{lessonId}/versions", null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, secondDraft.StatusCode);
        await SubmitVersionAsync(adminClient, lessonId, 2);
        using var secondPublish = await adminClient.PostAsJsonAsync(VersionPath(lessonId, "2/transition"), new { to = "published", note = (string?)null }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, secondPublish.StatusCode);
        Assert.Equal(2, await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));

        using var archived = await adminClient.PostAsJsonAsync(VersionPath(lessonId, "2/transition"), new { to = "archived", note = (string?)null }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, archived.StatusCode);
        Assert.Equal(1, await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));
    }

    private static string VersionPath(Guid lessonId, string suffix) => $"/staff/lessons/{lessonId}/versions/{suffix}";

    private static async Task CreateDraftAsync(HttpClient client, Guid lessonId, string contentJson)
    {
        using var created = await client.PostAsync($"/staff/lessons/{lessonId}/versions", null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        using var edited = await client.PutAsJsonAsync(
            VersionPath(lessonId, "1"),
            new { content = JsonDocument.Parse(contentJson).RootElement },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, edited.StatusCode);
    }

    private static Task SubmitAsync(HttpClient client, Guid lessonId) => SubmitVersionAsync(client, lessonId, 1);

    private static async Task SubmitVersionAsync(HttpClient client, Guid lessonId, int version)
    {
        using var submitted = await client.PostAsJsonAsync(VersionPath(lessonId, $"{version}/transition"), new { to = "in_review", note = (string?)null }, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, submitted.StatusCode);
    }

    private async Task<string> SlugAsync(Guid lessonId)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        return await db.Lessons.AsNoTracking().Where(lesson => lesson.Id == lessonId).Select(lesson => lesson.Slug).FirstAsync(TestContext.Current.CancellationToken);
    }

    private static async Task<LessonVersion> VersionRowAsync(PostgresApiFactory postgres, Guid lessonId)
    {
        using var scope = postgres.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        return await db.LessonVersions.AsNoTracking().FirstAsync(version => version.LessonId == lessonId && version.Version == 1, TestContext.Current.CancellationToken);
    }
}
