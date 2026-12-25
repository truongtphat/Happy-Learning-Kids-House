using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Lessons.Checks;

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
    int LessonSort,
    string? ContentLanguage,
    string? LatestMadeWith);

public sealed record LessonListResponse(IReadOnlyList<LessonListItemResponse> Lessons, bool HasMore);

public sealed record StaffLevelResponse(
    Guid Id,
    string IslandSlug,
    LocalizedTextResponse IslandName,
    LocalizedTextResponse Title,
    string? ContentLanguage,
    Guid IslandId);

public sealed record LessonDetailResponse(
    Guid Id,
    string Slug,
    Guid LevelId,
    LocalizedTextResponse Title,
    int? CurrentPublishedVersion,
    IReadOnlyList<LessonVersionSummaryResponse> Versions,
    string? ContentLanguage);

public sealed record LessonVersionSummaryResponse(
    int Version,
    string Status,
    Guid? AuthorId,
    Guid? ReviewerId,
    string? ReviewNote,
    DateTimeOffset? PublishedAt);

/// <param name="ContentHash">Sent back when publishing, so that only what was shown is published.</param>
/// <param name="MadeWith">The AI tool that worked on it, if any.</param>
/// <param name="ReviewNotes">During review: what a person should look at.</param>
/// <param name="PublishedVersion">What children have now.</param>
/// <param name="Pictures">Also those not in the library yet.</param>
public sealed record LessonVersionResponse(
    int Version,
    string Status,
    Guid? AuthorId,
    Guid? ReviewerId,
    string? ReviewNote,
    DateTimeOffset? PublishedAt,
    JsonElement Content,
    string ContentHash,
    string? MadeWith,
    IReadOnlyList<ContentProblem> ReviewNotes,
    string? MadeBy,
    int? PublishedVersion,
    IReadOnlyList<LessonPicture> Pictures);

public sealed record LessonPicture(string File, Guid MediaId);

public static class LessonResponseMapper
{
    public static LessonVersionSummaryResponse ToSummary(LessonVersion version) => new(
        version.Version,
        LessonVersionStatusNames.ToWireName(version.Status),
        version.AuthorId,
        version.ReviewerId,
        version.ReviewNote,
        version.PublishedAt);
}
