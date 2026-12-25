using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Lessons;

/// <param name="Status">Reviewers get only <c>in_review</c>; contributors see their own in every state.</param>
/// <param name="SentAt">Empty for versions sent before this was stored.</param>
public sealed record LessonInboxItem(
    Guid LessonId,
    int Version,
    LocalizedTextResponse Title,
    LocalizedTextResponse IslandName,
    string Status,
    Guid? MadeById,
    string? MadeBy,
    string? MadeWith,
    DateTimeOffset? SentAt,
    string? Note);

/// <summary>The lessons of the inbox: what waits for review, or one's own work.</summary>
public static class LessonInboxEndpoints
{
    private const int MaxListed = 200;

    public static IEndpointRouteBuilder MapLessonInboxEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/staff/inbox/lessons", List)
            .WithName("ListInboxLessons")
            .WithTags("Staff Lessons")
            .RequireAuthorization(StaffPolicies.OwnWork)
            .Produces<IReadOnlyList<LessonInboxItem>>()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        return endpoints;
    }

    private static async Task<IResult> List(ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var staffId = user.GetStaffId();
        var isStaff = StaffPolicies.Allows(user.GetStaffRole(), StaffPolicies.StaffOnly);
        var versions = isStaff
            ? db.LessonVersions.Where(version => version.Status == LessonVersionStatus.InReview).OrderBy(version => version.SentAt).ThenBy(version => version.Id)
            : db.LessonVersions.Where(version => version.AuthorId == staffId).OrderByDescending(version => version.Id);
        var rows = await (
            from version in versions.Take(MaxListed)
            join lesson in db.Lessons on version.LessonId equals lesson.Id
            join level in db.Levels on lesson.LevelId equals level.Id
            join island in db.Islands on level.IslandId equals island.Id
            select new
            {
                version.LessonId,
                version.Version,
                version.Status,
                version.AuthorId,
                version.MadeWith,
                version.SentAt,
                version.ReviewNote,
                lesson.TitleJson,
                IslandNameJson = island.NameJson,
                MadeBy = db.StaffUsers.Where(staff => staff.Id == version.AuthorId).Select(staff => staff.Name ?? staff.Email).FirstOrDefault(),
            })
            .AsNoTracking()
            .ToListAsync(cancellationToken);
        return TypedResults.Ok(rows.ConvertAll(row => new LessonInboxItem(
            row.LessonId,
            row.Version,
            LocalizedTextJson.Parse(row.TitleJson, $"lesson {row.LessonId}"),
            LocalizedTextJson.Parse(row.IslandNameJson, $"lesson {row.LessonId}"),
            LessonVersionStatusNames.ToWireName(row.Status),
            row.AuthorId,
            row.MadeBy,
            row.MadeWith,
            row.SentAt,
            row.ReviewNote)));
    }
}
