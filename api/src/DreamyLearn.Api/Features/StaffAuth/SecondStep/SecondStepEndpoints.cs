using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

public static class SecondStepEndpoints
{
    public const string WrongCode = "wrong_code";
    public const string TicketNotValid = "ticket_not_valid";
    public const string NotAvailable = "second_step_not_available";

    private const string AppName = "DreamyLearn";

    public static IEndpointRouteBuilder MapSecondStepEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff").WithTags("Staff");

        // Setup is open to a ticket as well, so these check the caller themselves.
        var open = group.MapGroup("/second-step")
            .AllowAnonymous()
            .RequireRateLimiting(RateLimiting.AuthPolicy)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);
        open.MapPost("", EnterCode).WithName("EnterSecondStep").Produces<AuthResponse>();
        open.MapPost("/setup", StartSetup).WithName("StartSecondStepSetup")
            .Produces<SecondStepSetupResponse>()
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status409Conflict);
        open.MapPost("/setup/confirm", ConfirmSetup).WithName("ConfirmSecondStepSetup")
            .Produces<SecondStepConfirmResponse>()
            .ProducesProblem(StatusCodes.Status403Forbidden);

        group.MapGet("/second-step", ReadStatus).WithName("GetSecondStep")
            .RequireAuthorization(StaffPolicies.StaffOnly)
            .Produces<SecondStepStatusResponse>()
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapPost("/confirm-password", ConfirmPassword).WithName("ConfirmStaffPassword")
            .RequireAuthorization(StaffPolicies.StaffOnly)
            .RequireRateLimiting(RateLimiting.PasswordPolicy)
            .Produces<AuthResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        return endpoints;
    }

    private static async Task<IResult> EnterCode(
        SecondStepRequest request,
        DreamyLearnDbContext db,
        SecondStepStore store,
        SecondStepTickets tickets,
        StaffSessions sessions,
        SignInLimiter limiter,
        TimeProvider clock,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        if (await tickets.ReadAsync(request.Ticket, SecondStepRules.EnterCode) is not { } ticket)
        {
            return InvalidTicket();
        }

        var now = clock.GetUtcNow();
        var limitKey = LimitKey(ticket.StaffId);
        if (limiter.WaitBeforeTry(limitKey, now) is { } wait)
        {
            return SignInLimiter.TooManyTries(httpContext.Response, wait);
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var staff = await StaffAccountLock.TakeAsync(db, ticket.StaffId, cancellationToken);
        if (staff is null || staff.SessionRound != ticket.SessionRound)
        {
            return InvalidTicket();
        }

        if (!await store.UseCodeAsync(staff.Id, request.Code, now, cancellationToken))
        {
            SecurityLog.Add(db, SecurityEvents.SecondStepWrong, now, staff.Id);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return ApiProblem.BadRequest(WrongCode);
        }

        limiter.Succeeded(limitKey);
        if (request.RememberComputer)
        {
            store.Remember(staff.Id, httpContext.Response, now);
        }

        var session = sessions.Start(staff, httpContext.Response, now);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.Ok(session);
    }

    private static async Task<IResult> StartSetup(
        SecondStepSetupRequest request,
        DreamyLearnDbContext db,
        SecondStepStore store,
        SecondStepTickets tickets,
        SecretBox box,
        TimeProvider clock,
        ClaimsPrincipal user,
        CancellationToken cancellationToken)
    {
        if (!box.IsAvailable)
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "Not available here.", NotAvailable);
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var (staff, problem) = await FindSetupOwnerAsync(request.Ticket, user, db, store, tickets, clock.GetUtcNow(), cancellationToken);
        if (staff is null)
        {
            return problem!;
        }

        var secret = Totp.ToBase32(await store.StartSetupAsync(staff.Id, cancellationToken));
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        var address = $"otpauth://totp/{AppName}:{Uri.EscapeDataString(staff.Email!)}?secret={secret}&issuer={AppName}";
        return TypedResults.Ok(new SecondStepSetupResponse(secret, address));
    }

    private static async Task<IResult> ConfirmSetup(
        SecondStepConfirmRequest request,
        DreamyLearnDbContext db,
        SecondStepStore store,
        SecondStepTickets tickets,
        StaffSessions sessions,
        SignInLimiter limiter,
        TimeProvider clock,
        ClaimsPrincipal user,
        HttpContext httpContext,
        CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        var (staff, problem) = await FindSetupOwnerAsync(request.Ticket, user, db, store, tickets, now, cancellationToken);
        if (staff is null)
        {
            return problem!;
        }

        var limitKey = LimitKey(staff.Id);
        if (limiter.WaitBeforeTry(limitKey, now) is { } wait)
        {
            return SignInLimiter.TooManyTries(httpContext.Response, wait);
        }

        if (await store.FinishSetupAsync(staff.Id, request.Code, now, cancellationToken) is not { } recoveryCodes)
        {
            return ApiProblem.BadRequest(WrongCode);
        }

        limiter.Succeeded(limitKey);
        SecurityLog.Add(db, SecurityEvents.SecondStepSetUp, now, staff.Id, staff.Id);
        // Sessions from before had only a password.
        await sessions.EndAllAsync(staff, now, cancellationToken);
        var session = sessions.Start(staff, httpContext.Response, now);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.Ok(new SecondStepConfirmResponse(session.AccessToken, session.ExpiresInSeconds, recoveryCodes));
    }

    private static async Task<Ok<SecondStepStatusResponse>> ReadStatus(
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        SecondStepStore store,
        SecretBox box,
        IOptions<SecondStepOptions> options,
        CancellationToken cancellationToken)
    {
        var staffId = user.GetStaffId();
        return TypedResults.Ok(new SecondStepStatusResponse(
            box.IsAvailable,
            options.Value.Required,
            await store.IsSetUpAsync(staffId, cancellationToken),
            await db.RecoveryCodes.CountAsync(code => code.StaffId == staffId, cancellationToken)));
    }

    private static async Task<IResult> ConfirmPassword(
        ConfirmPasswordRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        PasswordHasher<StaffUser> passwordHasher,
        StaffSessions sessions,
        SignInLimiter limiter,
        TimeProvider clock,
        HttpResponse response,
        CancellationToken cancellationToken)
    {
        var staffId = user.GetStaffId();
        var now = clock.GetUtcNow();
        var limitKey = $"{AccountKind.Staff}:password:{staffId}";
        if (limiter.WaitBeforeTry(limitKey, now) is { } wait)
        {
            return SignInLimiter.TooManyTries(response, wait);
        }

        var staff = await db.StaffUsers.AsNoTracking().FirstAsync(person => person.Id == staffId, cancellationToken);
        if (staff.PasswordHash is null
            || passwordHasher.VerifyHashedPassword(staff, staff.PasswordHash, request.Password ?? string.Empty) == PasswordVerificationResult.Failed)
        {
            // Not 401: the session itself is fine, and the Studio would try to renew it.
            return ApiProblem.BadRequest("wrong_password");
        }

        limiter.Succeeded(limitKey);
        return TypedResults.Ok(sessions.WithFreshPassword(staff, now));
    }

    // With a ticket only while nothing is set up: a stolen password must not replace the phone of the owner.
    private static async Task<(StaffUser? Staff, IResult? Problem)> FindSetupOwnerAsync(
        string? ticketText,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        SecondStepStore store,
        SecondStepTickets tickets,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        if (ticketText is not null)
        {
            var ticket = await tickets.ReadAsync(ticketText, SecondStepRules.SetUp);
            var owner = ticket is null ? null : await StaffAccountLock.TakeAsync(db, ticket.StaffId, cancellationToken);
            return owner is null || owner.SessionRound != ticket!.SessionRound || await store.IsSetUpAsync(owner.Id, cancellationToken)
                ? (null, InvalidTicket())
                : (owner, null);
        }

        if (user.FindStaffRole() is not { } role || !StaffPolicies.Allows(role, StaffPolicies.StaffOnly))
        {
            return (null, InvalidTicket());
        }

        return FreshPassword.IsFresh(user, now)
            ? (await StaffAccountLock.TakeAsync(db, user.GetStaffId(), cancellationToken), InvalidTicket())
            : (null, FreshPassword.Problem());
    }

    private static string LimitKey(Guid staffId) => $"{AccountKind.Staff}:second-step:{staffId}";

    private static ProblemHttpResult InvalidTicket() =>
        ApiProblem.Create(StatusCodes.Status401Unauthorized, "Sign in again.", TicketNotValid);
}
