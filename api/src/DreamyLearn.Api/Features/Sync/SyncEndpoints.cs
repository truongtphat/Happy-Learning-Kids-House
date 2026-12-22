using System.Globalization;
using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Access;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Rewards;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace DreamyLearn.Api.Features.Sync;

public static class SyncEndpoints
{
    private const int MaxEventsPerRequest = 200;
    private const int MaxRenewalsPerRequest = 20;
    private const string TooManyRenewals = "too_many_renewals";
    private const string TooManyEvents = "too_many_events";
    private const string InvalidCursor = "invalid_cursor";
    private const string IdConflict = "id_conflict";
    private const string UnknownLesson = "unknown_lesson";
    private const string SyncConflict = "sync_conflict";
    private const string UniqueViolationSqlState = "23505";
    private const int MaxAttempts = 2;

    public static IEndpointRouteBuilder MapSyncEndpoints(this IEndpointRouteBuilder endpoints)
    {
        endpoints.MapPost("/sync", SyncProgress)
            .WithName("Sync")
            .WithTags("Sync")
            .Produces<SyncResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .RequireAuthorization();

        return endpoints;
    }

    private static async Task<IResult> SyncProgress(
        SyncRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var ownsChild = await db.ChildProfiles.AnyAsync(
            child => child.Id == request.ChildId && child.ParentId == parentId,
            cancellationToken);
        if (!ownsChild)
        {
            return TypedResults.NotFound();
        }

        return await SyncChildAsync(request, db, cancellationToken);
    }

    // The caller has already checked that this child is theirs to sync.
    public static async Task<IResult> SyncChildAsync(SyncRequest request, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var renewals = request.Renewals ?? [];
        if (renewals.Count > MaxRenewalsPerRequest)
        {
            return Problem(StatusCodes.Status400BadRequest, "Too many renewals.", TooManyRenewals);
        }

        var events = request.Events ?? [];
        if (events.Count > MaxEventsPerRequest)
        {
            return Problem(StatusCodes.Status400BadRequest, "Too many events.", TooManyEvents);
        }

        if (request.PlayDay is not null)
        {
            var playDayReason = PlayDayRules.Validate(request.PlayDay, DateTimeOffset.UtcNow);
            if (playDayReason is not null)
            {
                return Problem(StatusCodes.Status400BadRequest, "Invalid play day.", playDayReason);
            }
        }

        var since = ParseCursor(request.Since);
        if (request.Since is not null && since is null)
        {
            return Problem(StatusCodes.Status400BadRequest, "Invalid cursor.", InvalidCursor);
        }

        var now = DateTimeOffset.UtcNow;
        var validationRejected = new List<RejectedEvent>();
        var validEvents = new List<SyncEvent>();
        foreach (var syncEvent in events)
        {
            var reason = SyncEventValidator.Validate(syncEvent, now);
            if (reason is null)
            {
                validEvents.Add(syncEvent);
            }
            else
            {
                validationRejected.Add(new RejectedEvent(syncEvent.Id, reason));
            }
        }

        var rejected = new List<RejectedEvent>(validationRejected);
        for (var attempt = 1; ; attempt++)
        {
            try
            {
                await StoreAndMergeAsync(db, request.ChildId, validEvents, now, rejected, cancellationToken);
                await UpsertPlayDayAsync(db, request.ChildId, request.PlayDay, now, cancellationToken);
                await GrantRewardsAsync(db, request.ChildId, now, cancellationToken);
                await ChildAccessReader.SaveRenewalsAsync(db, request.ChildId, renewals, now, cancellationToken);
                break;
            }
            catch (DbUpdateException exception) when (IsUniqueViolation(exception))
            {
                if (attempt >= MaxAttempts)
                {
                    return Problem(StatusCodes.Status409Conflict, "Sync conflict.", SyncConflict);
                }

                db.ChangeTracker.Clear();
                rejected = new List<RejectedEvent>(validationRejected);
            }
        }

        return TypedResults.Ok(await BuildResponseAsync(db, request.ChildId, since, now, rejected, cancellationToken));
    }

    private static async Task StoreAndMergeAsync(
        DreamyLearnDbContext db,
        Guid childId,
        IReadOnlyList<SyncEvent> validEvents,
        DateTimeOffset now,
        List<RejectedEvent> rejected,
        CancellationToken cancellationToken)
    {
        var lessonIdsBySlug = await LoadLessonIdsBySlugAsync(db, validEvents, cancellationToken);
        var resolvable = new List<SyncEvent>();
        foreach (var syncEvent in validEvents)
        {
            if (lessonIdsBySlug.ContainsKey(syncEvent.LessonId))
            {
                resolvable.Add(syncEvent);
            }
            else
            {
                rejected.Add(new RejectedEvent(syncEvent.Id, UnknownLesson));
            }
        }

        var newEvents = await SelectNewEventsAsync(db, childId, resolvable, rejected, cancellationToken);
        foreach (var syncEvent in newEvents)
        {
            db.ProgressEvents.Add(new ProgressEvent
            {
                Id = syncEvent.Id,
                ChildId = childId,
                LessonId = lessonIdsBySlug[syncEvent.LessonId],
                LessonVersion = syncEvent.LessonVersion,
                ActivityId = syncEvent.ActivityId,
                Type = ToEventType(syncEvent.Type),
                PayloadJson = SyncEventValidator.PayloadJsonOrEmpty(syncEvent.Payload),
                OccurredAt = SyncEventValidator.ClampOccurredAt(syncEvent.OccurredAt, now),
                ReceivedAt = now,
            });
        }

        await MergeIntoLessonProgressAsync(db, childId, newEvents, lessonIdsBySlug, now, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task UpsertPlayDayAsync(
        DreamyLearnDbContext db,
        Guid childId,
        PlayDay? playDay,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        if (playDay is null)
        {
            return;
        }

        var day = PlayDayRules.ParseDay(playDay.Date)!.Value;
        var row = await db.ChildPlayDays.FirstOrDefaultAsync(
            entry => entry.ChildId == childId && entry.Day == day,
            cancellationToken);

        if (row is null)
        {
            db.ChildPlayDays.Add(new ChildPlayDay
            {
                ChildId = childId,
                Day = day,
                Seconds = playDay.Seconds,
                UpdatedAt = now,
            });
        }
        else
        {
            row.Seconds = PlayDayRules.Merge(row.Seconds, playDay.Seconds);
            row.UpdatedAt = now;
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task GrantRewardsAsync(
        DreamyLearnDbContext db,
        Guid childId,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        await RewardGranter.GrantAsync(db, childId, now, cancellationToken);
        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task<Dictionary<string, Guid>> LoadLessonIdsBySlugAsync(
        DreamyLearnDbContext db,
        IReadOnlyList<SyncEvent> events,
        CancellationToken cancellationToken)
    {
        var slugs = events.Select(syncEvent => syncEvent.LessonId).Distinct().ToList();
        if (slugs.Count == 0)
        {
            return [];
        }

        // PostgreSQL has no min(uuid), so the lowest id per slug is picked in memory.
        var matches = await db.Lessons
            .AsNoTracking()
            .Where(lesson => slugs.Contains(lesson.Slug))
            .Select(lesson => new { lesson.Slug, lesson.Id })
            .ToListAsync(cancellationToken);

        return matches
            .GroupBy(match => match.Slug)
            .ToDictionary(group => group.Key, group => group.Min(match => match.Id));
    }

    private static async Task<List<SyncEvent>> SelectNewEventsAsync(
        DreamyLearnDbContext db,
        Guid childId,
        IReadOnlyList<SyncEvent> events,
        List<RejectedEvent> rejected,
        CancellationToken cancellationToken)
    {
        var ids = events.Select(syncEvent => syncEvent.Id).Distinct().ToList();
        var existingOwners = await db.ProgressEvents
            .AsNoTracking()
            .Where(progressEvent => ids.Contains(progressEvent.Id))
            .Select(progressEvent => new { progressEvent.Id, progressEvent.ChildId })
            .ToDictionaryAsync(entry => entry.Id, entry => entry.ChildId, cancellationToken);

        var newEvents = new List<SyncEvent>();
        var seenIds = new HashSet<Guid>();
        foreach (var syncEvent in events)
        {
            if (!seenIds.Add(syncEvent.Id))
            {
                continue;
            }

            if (!existingOwners.TryGetValue(syncEvent.Id, out var ownerId))
            {
                newEvents.Add(syncEvent);
            }
            else if (ownerId != childId)
            {
                rejected.Add(new RejectedEvent(syncEvent.Id, IdConflict));
            }
        }

        return newEvents;
    }

    private static async Task MergeIntoLessonProgressAsync(
        DreamyLearnDbContext db,
        Guid childId,
        IReadOnlyList<SyncEvent> newEvents,
        Dictionary<string, Guid> lessonIdsBySlug,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        var lessonIds = newEvents.Select(syncEvent => lessonIdsBySlug[syncEvent.LessonId]).Distinct().ToList();
        if (lessonIds.Count == 0)
        {
            return;
        }

        var existingRows = await db.LessonProgresses
            .Where(progress => progress.ChildId == childId && lessonIds.Contains(progress.LessonId))
            .ToDictionaryAsync(progress => progress.LessonId, cancellationToken);

        foreach (var lessonId in lessonIds)
        {
            var lessonEvents = newEvents
                .Where(syncEvent => lessonIdsBySlug[syncEvent.LessonId] == lessonId)
                .Select(syncEvent => new MergedEvent(
                    ToEventType(syncEvent.Type),
                    SyncEventValidator.ReadStars(syncEvent.Payload),
                    SyncEventValidator.ClampOccurredAt(syncEvent.OccurredAt, now)))
                .ToList();

            existingRows.TryGetValue(lessonId, out var existingRow);
            var merged = ProgressMerge.Apply(ToState(existingRow), lessonEvents);
            if (merged is null || (existingRow is not null && SameState(existingRow, merged)))
            {
                continue;
            }

            if (existingRow is null)
            {
                db.LessonProgresses.Add(new LessonProgress
                {
                    ChildId = childId,
                    LessonId = lessonId,
                    BestStars = merged.BestStars,
                    CompletedAt = merged.CompletedAt,
                    Attempts = merged.Attempts,
                    UpdatedAt = now,
                });
            }
            else
            {
                existingRow.BestStars = merged.BestStars;
                existingRow.CompletedAt = merged.CompletedAt;
                existingRow.Attempts = merged.Attempts;
                existingRow.UpdatedAt = now;
            }
        }
    }

    private static async Task<SyncResponse> BuildResponseAsync(
        DreamyLearnDbContext db,
        Guid childId,
        DateTimeOffset? since,
        DateTimeOffset now,
        List<RejectedEvent> rejected,
        CancellationToken cancellationToken)
    {
        var progressRows = await db.LessonProgresses
            .AsNoTracking()
            .Where(progress => progress.ChildId == childId && (since == null || progress.UpdatedAt >= since))
            .Join(
                db.Lessons,
                progress => progress.LessonId,
                lesson => lesson.Id,
                (progress, lesson) => new
                {
                    lesson.Slug,
                    progress.BestStars,
                    progress.CompletedAt,
                    progress.Attempts,
                    progress.UpdatedAt,
                })
            .ToListAsync(cancellationToken);

        var rewards = await db.ChildRewards
            .AsNoTracking()
            .Where(earned => earned.ChildId == childId && (since == null || earned.EarnedAt >= since))
            .Join(
                db.Rewards,
                earned => earned.RewardId,
                reward => reward.Id,
                (earned, reward) => new ChildRewardDto(reward.Slug, earned.EarnedAt))
            .ToListAsync(cancellationToken);

        var cursor = progressRows.Count == 0
            ? since ?? now
            : progressRows.Max(row => row.UpdatedAt);

        return new SyncResponse(
            cursor.ToString("O", CultureInfo.InvariantCulture),
            progressRows
                .Select(row => new LessonProgressDto(row.Slug, row.BestStars, row.CompletedAt, row.Attempts))
                .ToList(),
            rewards,
            rejected,
            await ChildAccessReader.ReadAsync(db, childId, now, cancellationToken));
    }

    private static DateTimeOffset? ParseCursor(string? since)
    {
        if (since is null)
        {
            return null;
        }

        return DateTimeOffset.TryParse(since, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var parsed)
            ? parsed
            : null;
    }

    private static ProgressEventType ToEventType(string type) => type switch
    {
        "started" => ProgressEventType.Started,
        "answered" => ProgressEventType.Answered,
        _ => ProgressEventType.Completed,
    };

    private static ProgressState? ToState(LessonProgress? row) =>
        row is null ? null : new ProgressState(row.BestStars, row.CompletedAt, row.Attempts);

    private static bool SameState(LessonProgress row, ProgressState state) =>
        row.BestStars == state.BestStars && row.CompletedAt == state.CompletedAt && row.Attempts == state.Attempts;

    private static bool IsUniqueViolation(DbUpdateException exception) =>
        exception.InnerException is PostgresException { SqlState: UniqueViolationSqlState };

    private static ProblemHttpResult Problem(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
