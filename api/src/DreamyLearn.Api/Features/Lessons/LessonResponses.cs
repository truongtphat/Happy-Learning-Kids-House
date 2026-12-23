using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;

namespace DreamyLearn.Api.Features.Lessons;

public sealed record LessonListItemResponse(
    Guid Id,
    string Slug,
    Guid LevelId,
    LocalizedTextResponse Title,
    int? CurrentPublishedVersion,
    int? LatestVersion,
    string? LatestStatus,
    Guid? LatestAuthorId,
    string IslandSlug,
    LocalizedTextResponse IslandName,
    LocalizedTextResponse LevelTitle,
    int IslandSort,
    int LevelSort,
    int LessonSort);

public sealed record LessonDetailResponse(
    Guid Id,
    string Slug,
    Guid LevelId,
    LocalizedTextResponse Title,
    int? CurrentPublishedVersion,
    IReadOnlyList<LessonVersionSummaryResponse> Versions);

public sealed record LessonVersionSummaryResponse(
    int Version,
    string Status,
    Guid? AuthorId,
    Guid? ReviewerId,
    string? ReviewNote,
    DateTimeOffset? PublishedAt);

public sealed record LessonVersionResponse(
    int Version,
    string Status,
    Guid? AuthorId,
    Guid? ReviewerId,
    string? ReviewNote,
    DateTimeOffset? PublishedAt,
    JsonElement Content);

public static class LessonResponseMapper
{
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    public static LessonVersionSummaryResponse ToSummary(LessonVersion version) => new(
        version.Version,
        LessonVersionStatusNames.ToWireName(version.Status),
        version.AuthorId,
        version.ReviewerId,
        version.ReviewNote,
        version.PublishedAt);

    public static LessonVersionResponse ToVersionResponse(LessonVersion version) => new(
        version.Version,
        LessonVersionStatusNames.ToWireName(version.Status),
        version.AuthorId,
        version.ReviewerId,
        version.ReviewNote,
        version.PublishedAt,
        JsonSerializer.Deserialize<JsonElement>(version.ContentJson, _jsonOptions));

    public static LocalizedTextResponse ParseTitle(string titleJson, Guid lessonId)
    {
        try
        {
            return JsonSerializer.Deserialize<LocalizedTextResponse>(titleJson, _jsonOptions)
                ?? throw new InvalidOperationException($"A title or name for lesson {lessonId} is empty.");
        }
        catch (JsonException exception)
        {
            throw new InvalidOperationException($"A title or name for lesson {lessonId} is not valid JSON.", exception);
        }
    }
}
