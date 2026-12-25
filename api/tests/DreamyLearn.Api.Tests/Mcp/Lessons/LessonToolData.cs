using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Lessons.Checks;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Client;

namespace DreamyLearn.Api.Tests.Mcp.Lessons;

/// <summary>Lessons as an AI tool sends them: without their place, which comes from the level.</summary>
public static class LessonToolData
{
    public const string Goal = "it-known-goal";

    private static readonly string[] _place = ["schemaVersion", "lessonId", "island", "level"];

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public static async Task<Guid> AddLevelAsync(PostgresApiFactory factory, string? contentLanguage = null)
    {
        await LessonTestClient.AddGoalAsync(factory, Goal);
        return await ApiTestClient.QueryDatabaseAsync(factory, async db => (await LessonTestData.AddLevelAsync(db, contentLanguage)).Id);
    }

    public static JsonObject Content(string english = "Know the letter A", string vietnamese = "Nhận biết chữ A")
    {
        var content = LessonExamples.Lesson();
        foreach (var field in _place)
        {
            content.Remove(field);
        }

        content["objective"] = new JsonObject { ["en"] = english, ["vi"] = vietnamese };
        content["curriculum"] = LessonTestClient.Goals(Goal);
        return content;
    }

    public static Task<JsonElement> CreateAsync(this McpClient tool, Guid levelId, JsonObject? content = null, string title = "Letter A") =>
        tool.AskAsync("create_lesson", new { levelId, title = new { en = title, vi = "Chữ A" }, content = content ?? Content() });

    public static Guid LessonIdOf(JsonElement answer) => answer.GetProperty("lessonId").GetGuid();

    public static List<string> CodesOf(JsonElement answer) =>
        answer.GetProperty("problems").EnumerateArray().Select(problem => problem.GetProperty("code").GetString()!).ToList();

    public static Task<int> SetStateAsync(PostgresApiFactory factory, Guid lessonId, LessonVersionStatus status, string? note = null) =>
        ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            if (status == LessonVersionStatus.Published)
            {
                await db.Lessons.Where(lesson => lesson.Id == lessonId)
                    .ExecuteUpdateAsync(set => set.SetProperty(lesson => lesson.CurrentPublishedVersion, 1), Token);
            }

            return await db.LessonVersions.Where(version => version.LessonId == lessonId && version.Version == 1)
                .ExecuteUpdateAsync(set => set.SetProperty(version => version.Status, status).SetProperty(version => version.ReviewNote, note), Token);
        });
}
