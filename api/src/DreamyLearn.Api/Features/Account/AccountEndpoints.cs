using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Paths;
using DreamyLearn.Api.Features.Summary;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Account;

public static class AccountEndpoints
{
    public static IEndpointRouteBuilder MapAccountEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/account")
            .WithTags("Account")
            .RequireAuthorization();

        group.MapGet("/export", ExportAccount)
            .WithName("ExportAccount")
            .Produces<AccountExport>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized);
        group.MapDelete("", DeleteAccount)
            .WithName("DeleteAccount")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests)
            .RequireRateLimiting(RateLimiting.PasswordPolicy);

        return endpoints;
    }

    private static async Task<IResult> ExportAccount(
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var parent = await db.ParentAccounts
            .AsNoTracking()
            .FirstOrDefaultAsync(account => account.Id == parentId, cancellationToken);
        if (parent is null)
        {
            return TypedResults.Unauthorized();
        }

        var children = await db.ChildProfiles
            .AsNoTracking()
            .Where(child => child.ParentId == parentId)
            .OrderBy(child => child.CreatedAt)
            .ToListAsync(cancellationToken);
        var childIds = children.Select(child => child.Id).ToList();

        var lessonProgress = await (
            from progress in db.LessonProgresses.AsNoTracking()
            join lesson in db.Lessons.AsNoTracking() on progress.LessonId equals lesson.Id
            where childIds.Contains(progress.ChildId)
            select new LessonProgressRow(progress.ChildId, lesson.Slug, progress.BestStars, progress.CompletedAt, progress.Attempts))
            .ToListAsync(cancellationToken);

        var lessonRecord = await LessonRecordQuery.ForChildren(db, childIds).ToListAsync(cancellationToken);

        var playDays = await db.ChildPlayDays
            .AsNoTracking()
            .Where(entry => childIds.Contains(entry.ChildId))
            .ToListAsync(cancellationToken);

        var rewards = await (
            from earned in db.ChildRewards.AsNoTracking()
            join reward in db.Rewards.AsNoTracking() on earned.RewardId equals reward.Id
            where childIds.Contains(earned.ChildId)
            select new ChildRewardRow(earned.ChildId, reward.Slug, earned.EarnedAt))
            .ToListAsync(cancellationToken);

        var learningEvents = await (
            from progressEvent in db.ProgressEvents.AsNoTracking()
            join lesson in db.Lessons.AsNoTracking() on progressEvent.LessonId equals lesson.Id
            where childIds.Contains(progressEvent.ChildId)
            select new LearningEventRow(progressEvent.ChildId, lesson.Slug, progressEvent))
            .ToListAsync(cancellationToken);

        var sessions = await db.RefreshTokens
            .AsNoTracking()
            .Where(token => token.ParentId == parentId && token.AccountKind == AccountKind.Parent)
            .Select(token => new SessionRow(token.FamilyId, token.CreatedAt, token.ExpiresAt))
            .ToListAsync(cancellationToken);

        var accessPasses = await db.AccessPasses
            .AsNoTracking()
            .Where(pass => childIds.Contains(pass.ChildId))
            .ToListAsync(cancellationToken);
        var devices = await db.DeviceLinks
            .AsNoTracking()
            .Where(link => childIds.Contains(link.ChildId))
            .ToListAsync(cancellationToken);

        var export = AccountExportBuilder.Build(
            DateTimeOffset.UtcNow,
            parent,
            children,
            new AccountExportRows(lessonProgress, lessonRecord, playDays, rewards, learningEvents, sessions, accessPasses, devices, await ReadPathsAsync(db, parentId, cancellationToken)));

        response.Headers["Content-Disposition"] = "attachment; filename=\"dreamylearn-export.json\"";
        response.Headers["Cache-Control"] = "no-store";
        return TypedResults.Ok(export);
    }

    private static async Task<List<ExportedPath>> ReadPathsAsync(DreamyLearnDbContext db, Guid parentId, CancellationToken cancellationToken)
    {
        var paths = await db.LearningPaths
            .AsNoTracking()
            .Where(path => path.ParentId == parentId)
            .OrderBy(path => path.CreatedAt)
            .ToListAsync(cancellationToken);
        var pathIds = paths.Select(path => path.Id).ToList();
        var lessons = await PathRows.LessonsAsync(db, pathIds, cancellationToken);
        var children = await PathRows.ChildrenAsync(db, pathIds, cancellationToken);

        return paths
            .Select(path => new ExportedPath(
                path.Title,
                lessons[path.Id].ToList(),
                children[path.Id].Select(given => new ExportedPathChild(given.ChildId, given.GivenAt)).ToList(),
                path.CreatedAt,
                path.UpdatedAt))
            .ToList();
    }

    private static async Task<IResult> DeleteAccount(
        [FromBody] DeleteAccountRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        CancellationToken cancellationToken)
    {
        var parentId = user.GetParentId();
        var check = await ParentPasswordCheck.VerifyAsync(db, passwordHasher, parentId, request.Password, cancellationToken);
        if (check.Problem is not null)
        {
            return check.Problem;
        }

        // Children and everything stored about them cascade from the parent row in the database.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await db.RefreshTokens
            .Where(token => token.ParentId == parentId && token.AccountKind == AccountKind.Parent)
            .ExecuteDeleteAsync(cancellationToken);
        await db.ParentAccounts
            .Where(account => account.Id == parentId)
            .ExecuteDeleteAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.NoContent();
    }
}
