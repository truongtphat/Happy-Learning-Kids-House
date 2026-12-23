using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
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
        using var created = await client.PostAsync($"/staff/lessons/{lessonId}/versions", null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        using var scope = factory.Services.CreateScope();
        var slowSave = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var draft = await slowSave.LessonVersions.SingleAsync(version => version.LessonId == lessonId, TestContext.Current.CancellationToken);
        using var submitted = await TransitionAsync(client, lessonId, "in_review");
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

        for (var version = 1; version <= Rounds; version++)
        {
            using var created = await client.PostAsync($"/staff/lessons/{lessonId}/versions", null, TestContext.Current.CancellationToken);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);

            var saves = Enumerable.Range(0, 4).Select(save => SaveAsync(client, lessonId, version, $"v{version} save {save}")).ToList();
            using var submitted = await SubmitUntilAcceptedAsync(client, lessonId, version);
            using var published = await TransitionAsync(client, lessonId, "published", version);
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
            var response = await TransitionAsync(client, lessonId, "in_review", version);
            if (response.StatusCode == HttpStatusCode.OK)
            {
                return response;
            }

            // A save won the race; the author presses the button again.
            Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
            response.Dispose();
        }
    }

    private static Task<HttpResponseMessage> TransitionAsync(HttpClient client, Guid lessonId, string to, int version = 1) =>
        client.PostAsJsonAsync($"/staff/lessons/{lessonId}/versions/{version}/transition", new { to, note = (string?)null }, TestContext.Current.CancellationToken);

    private static async Task<HttpStatusCode> SaveAsync(HttpClient client, Guid lessonId, int version, string title)
    {
        using var response = await client.PutAsJsonAsync($"/staff/lessons/{lessonId}/versions/{version}", new { content = new { marker = title } }, TestContext.Current.CancellationToken);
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
        return document.RootElement.TryGetProperty("marker", out var marker) ? marker.GetString() : null;
    }
}
