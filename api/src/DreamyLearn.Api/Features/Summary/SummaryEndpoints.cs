using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Paths;
using DreamyLearn.Api.Features.Sync;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Summary;

public static class SummaryEndpoints
{
    private const int RecentLessonCount = 5;

    public static IEndpointRouteBuilder MapSummaryEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapGet("/children/{id:guid}/summary", GetChildSummary)
            .WithName("GetChildSummary")
            .WithTags("Summary")
            .Produces<SummaryResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .RequireAuthorization();

        return endpoints;
    }

    private static async Task<IResult> GetChildSummary(
        Guid id,
        string? today,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var ownsChild = await db.ChildProfiles.AnyAsync(
            child => child.Id == id && child.ParentId == parentId,
            cancellationToken);
        if (!ownsChild)
        {
            return TypedResults.NotFound();
        }

        var lastPlayDay = PlayDayRules.LocalToday(today, DateTimeOffset.UtcNow);
        var firstPlayDay = lastPlayDay.AddDays(-(SummaryBuilder.PlayDayWindowDays - 1));

        var progressRows = await db.LessonProgresses
            .AsNoTracking()
            .Where(progress => progress.ChildId == id)
            .ToListAsync(cancellationToken);

        var playDayRows = await db.ChildPlayDays
            .AsNoTracking()
            .Where(entry => entry.ChildId == id && entry.Day >= firstPlayDay)
            .Select(entry => new { entry.Day, entry.Seconds })
            .ToListAsync(cancellationToken);

        var completedLessonIds = progressRows
            .Where(progress => progress.CompletedAt is not null)
            .Select(progress => progress.LessonId)
            .ToHashSet();

        var publishedLessonTags = await (
            from link in db.LessonCurriculums.AsNoTracking()
            join lesson in db.Lessons.AsNoTracking() on link.LessonId equals lesson.Id
            join tag in db.CurriculumTags.AsNoTracking() on link.CurriculumTagId equals tag.Id
            where lesson.CurrentPublishedVersion != null
            select new { link.LessonId, tag.Framework, tag.Code })
            .ToListAsync(cancellationToken);

        var recentRows = progressRows
            .Where(progress => progress.CompletedAt is not null)
            .OrderByDescending(progress => progress.CompletedAt)
            .Take(RecentLessonCount)
            .ToList();
        var recentSlugs = await db.Lessons
            .AsNoTracking()
            .Where(lesson => recentRows.Select(row => row.LessonId).Contains(lesson.Id))
            .ToDictionaryAsync(lesson => lesson.Id, lesson => lesson.Slug, cancellationToken);

        return TypedResults.Ok(new SummaryResponse(
            SummaryBuilder.Totals(progressRows),
            SummaryBuilder.PlayDays(playDayRows.Select(row => (row.Day, row.Seconds)), lastPlayDay),
            SummaryBuilder.Skills(
                publishedLessonTags.Select(link => (link.LessonId, link.Framework, link.Code)),
                completedLessonIds),
            recentRows
                .Where(row => recentSlugs.ContainsKey(row.LessonId))
                .Select(row => new RecentLessonDto(recentSlugs[row.LessonId], row.BestStars, row.CompletedAt!.Value))
                .ToList(),
            SummaryBuilder.Path(await ChildPathReader.ReadAsync(db, id, cancellationToken), completedLessonIds)));
    }
}
