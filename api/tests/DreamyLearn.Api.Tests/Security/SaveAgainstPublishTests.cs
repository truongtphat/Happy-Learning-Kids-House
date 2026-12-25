using System.Net;
using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Security;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class SaveAgainstPublishTests(PostgresApiFactory factory)
{
    private const int Rounds = 50;

    [Fact]
    public async Task ASaveThatStartedBeforeSubmittingCannotChangeWhatIsReviewed()
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(factory, admin);
        await LessonTestClient.StartVersionAsync(client, lessonId);
        using var saved = await LessonTestClient.SaveAsync(client, lessonId, await LessonTestClient.ReadyContentAsync(factory, lessonId));
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);

        using var scope = factory.Services.CreateScope();
        var slowSave = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var draft = await slowSave.LessonVersions.SingleAsync(version => version.LessonId == lessonId, TestContext.Current.CancellationToken);
        using var submitted = await LessonTestClient.MoveAsync(client, lessonId, "in_review");
        Assert.Equal(HttpStatusCode.OK, submitted.StatusCode);
        draft.ContentJson = "{\"title\":\"Not reviewed\"}";

        await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => slowSave.SaveChangesAsync(TestContext.Current.CancellationToken));
    }

    // One lesson is published while its author keeps saving: the pack must hold the same text as the database.
    [Fact]
    public async Task SavingWhilePublishingNeverMakesPackAndDatabaseDiffer()
    {
        using var root = new TempMediaRoot();
        using var app = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(app, admin);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var slug = await ApiTestClient.QueryDatabaseAsync(app, db =>
            db.Lessons.Where(lesson => lesson.Id == lessonId).Select(lesson => lesson.Slug).SingleAsync(TestContext.Current.CancellationToken));

        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        await LessonTestClient.SendReadyLessonAsync(factory, client, lessonId);
        using var first = await LessonTestClient.MoveAsync(client, lessonId, "published");

        for (var version = 2; version <= Rounds + 1; version++)
        {
            await LessonTestClient.StartVersionAsync(client, lessonId);

            var saves = Enumerable.Range(0, 4).Select(save => SaveAsync(client, lessonId, version, content, $"v{version} save {save}")).ToList();
            using var submitted = await SubmitUntilAcceptedAsync(client, lessonId, version);
            using var published = await LessonTestClient.MoveAsync(client, lessonId, "published", version);
            var answers = await Task.WhenAll(saves);

            Assert.Equal(HttpStatusCode.OK, published.StatusCode);
            Assert.All(answers, answer => Assert.Contains(answer, new[] { HttpStatusCode.OK, HttpStatusCode.Conflict }));
            Assert.Equal(await StoredTitleAsync(app, lessonId, version), await PackTitleAsync(root.Path, slug, version));
        }
    }

    private static async Task<HttpResponseMessage> SubmitUntilAcceptedAsync(HttpClient client, Guid lessonId, int version)
    {
        while (true)
        {
            var response = await LessonTestClient.MoveAsync(client, lessonId, "in_review", version);
            if (response.StatusCode == HttpStatusCode.OK)
            {
                return response;
            }

            // A save won the race; the author presses the button again.
            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
            response.Dispose();
        }
    }

    private static async Task<HttpStatusCode> SaveAsync(HttpClient client, Guid lessonId, int version, JsonObject content, string title)
    {
        var marked = content.DeepClone();
        marked["objective"]!["en"] = title;
        using var response = await LessonTestClient.SaveAsync(client, lessonId, marked, version);
        return response.StatusCode;
    }

    private static Task<string?> StoredTitleAsync(WebApplicationFactory<Program> app, Guid lessonId, int version) =>
        ApiTestClient.QueryDatabaseAsync(app, async db => MarkerOf(await db.LessonVersions
            .Where(stored => stored.LessonId == lessonId && stored.Version == version)
            .Select(stored => stored.ContentJson)
            .SingleAsync(TestContext.Current.CancellationToken)));

    private static async Task<string?> PackTitleAsync(string root, string slug, int version)
    {
        var folder = Path.Combine(root, "packs", slug, $"v{version}");
        var lesson = Directory.EnumerateFiles(folder, "lesson*.json").Single();
        return MarkerOf(await File.ReadAllTextAsync(lesson, TestContext.Current.CancellationToken));
    }

    private static string? MarkerOf(string json)
    {
        using var document = JsonDocument.Parse(json);
        return document.RootElement.GetProperty("objective").GetProperty("en").GetString();
    }
}
