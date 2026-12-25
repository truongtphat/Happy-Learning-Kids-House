using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons.Checks;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Lessons;

/// <summary>Writes, sends and publishes lessons through the API, like the Studio does.</summary>
public static class LessonTestClient
{
    private const string GoalCode = "it-known-goal";
    private const string NoDescription = "{}";

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    /// <summary>Content that passes review, in the right place and with a goal that exists.</summary>
    public static async Task<JsonObject> ReadyContentAsync(WebApplicationFactory<Program> factory, Guid lessonId)
    {
        await AddGoalAsync(factory, GoalCode);
        var place = await ApiTestClient.QueryDatabaseAsync(factory, db => (
            from lesson in db.Lessons
            join level in db.Levels on lesson.LevelId equals level.Id
            join island in db.Islands on level.IslandId equals island.Id
            where lesson.Id == lessonId
            select new { lesson.Slug, Island = island.Slug, Level = level.Sort + 1, level.ContentLanguage }).SingleAsync(Token));
        var content = LessonExamples.Lesson();
        content["lessonId"] = place.Slug;
        content["island"] = place.Island;
        content["level"] = place.Level;
        content["curriculum"] = Goals(GoalCode);
        if (place.ContentLanguage is not null)
        {
            content["contentLanguage"] = place.ContentLanguage;
        }

        return content;
    }

    public static JsonArray Goals(params string[] codes) =>
        [.. codes.Select(code => new JsonObject { ["framework"] = "vn-gdpt-2018", ["level"] = "grade-1", ["code"] = code })];

    public static Task AddGoalAsync(WebApplicationFactory<Program> factory, string code) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO curriculum_tag (id, framework, subject, grade_or_level, code, description_json)
            VALUES ({Guid.NewGuid()}, 'vn-gdpt-2018', 'math', 'grade-1', {code}, {NoDescription}::jsonb)
            ON CONFLICT (framework, code) DO NOTHING
            """,
            Token));

    public static async Task StartVersionAsync(HttpClient client, Guid lessonId)
    {
        using var response = await client.PostAsync(VersionPath(lessonId), null, Token);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    public static Task<HttpResponseMessage> SaveAsync(HttpClient client, Guid lessonId, JsonNode content, int version = 1) =>
        client.PutAsJsonAsync(VersionPath(lessonId, version), new { content }, Token);

    public static async Task<LessonVersionResponse> ReadAsync(HttpClient client, Guid lessonId, int version = 1) =>
        (await client.GetFromJsonAsync<LessonVersionResponse>(VersionPath(lessonId, version), Token))!;

    /// <summary>Publishing names the content that is there now, unless the test gives another hash.</summary>
    public static async Task<HttpResponseMessage> MoveAsync(HttpClient client, Guid lessonId, string to, int version = 1, string? note = null, string? contentHash = null)
    {
        if (to == "published")
        {
            contentHash ??= (await ReadAsync(client, lessonId, version)).ContentHash;
        }

        return await client.PostAsJsonAsync($"{VersionPath(lessonId, version)}/transition", new { to, note, contentHash }, Token);
    }

    /// <summary>A first version with content that passes, sent to review.</summary>
    public static async Task SendReadyLessonAsync(WebApplicationFactory<Program> factory, HttpClient client, Guid lessonId)
    {
        await StartVersionAsync(client, lessonId);
        using var saved = await SaveAsync(client, lessonId, await ReadyContentAsync(factory, lessonId));
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        using var sent = await MoveAsync(client, lessonId, "in_review");
        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
    }

    private static string VersionPath(Guid lessonId, int? version = null) =>
        version is null ? $"/staff/lessons/{lessonId}/versions" : $"/staff/lessons/{lessonId}/versions/{version}";
}
