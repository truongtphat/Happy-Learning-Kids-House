using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

public static class AccessRequestEndpoints
{
    public const int MaxNameLength = 80;
    public const int MaxTextLength = 500;

    private const int MaxWaiting = 100;

    public static IEndpointRouteBuilder MapAccessRequestEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/ai-access/requests").WithTags("AI access").AllowAnonymous();

        group.MapGet("", ReadInfo).WithName("GetAccessRequestInfo").Produces<AccessRequestInfo>();
        group.MapPost("", Create).WithName("RequestAccess")
            .RequireRateLimiting(RateLimiting.AccessRequestPolicy)
            .Produces(StatusCodes.Status202Accepted)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict)
            .ProducesProblem(StatusCodes.Status429TooManyRequests);

        return endpoints;
    }

    private static async Task<Ok<AccessRequestInfo>> ReadInfo(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        TypedResults.Ok(new AccessRequestInfo(
            await db.AiSettings.AnyAsync(settings => settings.AccessOn && settings.RequestsOn, cancellationToken),
            ContributorTerms.Current));

    // Known and unknown emails take the same steps and get the same answer, and an existing account is never changed.
    private static async Task<IResult> Create(
        AccessRequest request,
        DreamyLearnDbContext db,
        PasswordHasher<StaffUser> passwordHasher,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var errors = Validate(request);
        if (errors.Count > 0)
        {
            return ApiProblem.BadRequest(errors);
        }

        var now = clock.GetUtcNow();
        var person = new StaffUser
        {
            Id = Guid.NewGuid(),
            Email = AuthRequestValidator.NormalizeEmail(request.Email),
            PasswordHash = string.Empty,
            Role = StaffRole.Contributor,
            AccessState = AccessState.Waiting,
            Name = PlainText.Read(request.Name, MaxNameLength),
            Reason = PlainText.Read(request.Reason, MaxTextLength, allowLines: true),
            Areas = AiAreas.Read(request.Areas)!,
            TermsVersion = request.TermsVersion,
            CheckWord = CheckWord.Create(),
            RequestedAt = now,
        };
        // Slow on purpose: for every email, and before others have to wait.
        person.PasswordHash = passwordHasher.HashPassword(person, request.Password!);

        // One request after the other, so many at once cannot pass the limit. Closed also when the row is missing.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        var settings = await db.AiSettings
            .FromSql($"SELECT * FROM ai_settings WHERE id = {AiSettings.OnlyId} FOR UPDATE")
            .AsNoTracking()
            .FirstOrDefaultAsync(cancellationToken);
        if (settings is not { AccessOn: true, RequestsOn: true })
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "Requests are closed.", AiAccessErrors.RequestsClosed);
        }

        var waiting = await db.StaffUsers.CountAsync(staff => staff.AccessState == AccessState.Waiting, cancellationToken);
        if (waiting >= MaxWaiting)
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "Too many requests are waiting.", AiAccessErrors.TooManyWaiting);
        }

        var existingId = await db.StaffUsers
            .Where(staff => staff.Email == person.Email)
            .Select(staff => (Guid?)staff.Id)
            .FirstOrDefaultAsync(cancellationToken);
        if (existingId is null)
        {
            db.StaffUsers.Add(person);
        }

        SecurityLog.Add(
            db,
            existingId is null ? SecurityEvents.AccessRequested : SecurityEvents.RequestForExistingAccount,
            now,
            existingId ?? person.Id);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.StatusCode(StatusCodes.Status202Accepted);
    }

    private static List<string> Validate(AccessRequest request)
    {
        var errors = new List<string>();
        AddUnless(PlainText.Read(request.Name, MaxNameLength) is not null, AiAccessErrors.InvalidName);
        AddUnless(
            StaffAuthRequestValidator.IsValidEmail(AuthRequestValidator.NormalizeEmail(request.Email)),
            AuthRequestValidator.InvalidEmail);
        AddUnless(AuthRequestValidator.IsValidPassword(request.Password), AuthRequestValidator.WeakPassword);
        AddUnless(PlainText.Read(request.Reason, MaxTextLength, allowLines: true) is not null, AiAccessErrors.InvalidReason);
        AddUnless(AiAreas.Read(request.Areas) is not null, AiAccessErrors.InvalidAreas);
        AddUnless(request.TermsVersion == ContributorTerms.Current, AiAccessErrors.TermsRequired);
        return errors;

        void AddUnless(bool isValid, string error)
        {
            if (!isValid)
            {
                errors.Add(error);
            }
        }
    }
}
