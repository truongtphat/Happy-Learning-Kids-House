using System.Net;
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
        await LessonTestClient.SendReadyLessonAsync(factory, authorClient, lessonId);

        using var published = await LessonTestClient.MoveAsync(reviewerClient, lessonId, "published", note: "Good.");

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
        var pictureName = $"{Guid.CreateVersion7()}.webp";
        await PackTestData.AddImageAsync(factory, $"media/{pictureName}", PackPlanner.MaxVariantBytes + 1);
        await LessonTestClient.StartVersionAsync(authorClient, lessonId);
        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        content["activities"]![0]!["choices"]![0]!["image"] = pictureName;
        using var saved = await LessonTestClient.SaveAsync(authorClient, lessonId, content);
        using var sent = await LessonTestClient.MoveAsync(authorClient, lessonId, "in_review");
        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);

        using var published = await LessonTestClient.MoveAsync(reviewerClient, lessonId, "published", note: "Check.");

        Assert.Equal(HttpStatusCode.Conflict, published.StatusCode);
        Assert.Contains("pack_too_large", await ApiTestClient.ErrorCodesAsync(published));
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
        await LessonTestClient.SendReadyLessonAsync(factory, adminClient, lessonId);
        using var firstPublish = await LessonTestClient.MoveAsync(adminClient, lessonId, "published");
        Assert.Equal(HttpStatusCode.OK, firstPublish.StatusCode);
        await LessonTestClient.StartVersionAsync(adminClient, lessonId);
        using var secondSent = await LessonTestClient.MoveAsync(adminClient, lessonId, "in_review", version: 2);
        using var secondPublish = await LessonTestClient.MoveAsync(adminClient, lessonId, "published", version: 2);
        Assert.Equal(HttpStatusCode.OK, secondPublish.StatusCode);
        Assert.Equal(2, await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));

        using var archived = await LessonTestClient.MoveAsync(adminClient, lessonId, "archived", version: 2);

        Assert.Equal(HttpStatusCode.OK, archived.StatusCode);
        Assert.Equal(1, await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));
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
