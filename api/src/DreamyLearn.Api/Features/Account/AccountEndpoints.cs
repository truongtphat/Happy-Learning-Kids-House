using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Account;

public static class AccountEndpoints
{
    private const string InvalidCredentials = "invalid_credentials";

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
            .RequireRateLimiting(RateLimiting.AuthPolicy);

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

        var export = AccountExportBuilder.Build(
            DateTimeOffset.UtcNow,
            parent,
            children,
            new AccountExportRows(lessonProgress, playDays, rewards, learningEvents, sessions));

        response.Headers["Content-Disposition"] = "attachment; filename=\"dreamylearn-export.json\"";
        response.Headers["Cache-Control"] = "no-store";
        return TypedResults.Ok(export);
    }

    private static async Task<IResult> DeleteAccount(
        [FromBody] DeleteAccountRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(request.Password))
        {
            return TypedResults.Problem(
                title: "Invalid request.",
                statusCode: StatusCodes.Status400BadRequest,
                extensions: new Dictionary<string, object?> { ["errors"] = new[] { AuthRequestValidator.MissingCredentials } });
        }

        var parentId = user.GetParentId();
        var parent = await db.ParentAccounts.FirstOrDefaultAsync(account => account.Id == parentId, cancellationToken);
        if (parent is null)
        {
            return TypedResults.Unauthorized();
        }

        var verification = passwordHasher.VerifyHashedPassword(parent, parent.PasswordHash, request.Password);
        if (verification == PasswordVerificationResult.Failed)
        {
            return TypedResults.Problem(
                title: "Invalid credentials.",
                statusCode: StatusCodes.Status401Unauthorized,
                extensions: new Dictionary<string, object?> { ["errors"] = new[] { InvalidCredentials } });
        }

        // Children, progress, play days and rewards cascade from the parent row in the database.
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
