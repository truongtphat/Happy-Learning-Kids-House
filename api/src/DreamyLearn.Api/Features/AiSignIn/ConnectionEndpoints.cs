using System.Security.Claims;
using System.Text.Json.Serialization;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace DreamyLearn.Api.Features.AiSignIn;

// IsLocal: the answer goes to a program on the person's own computer, which we cannot check.
public sealed record ConnectRequestResponse(string Tool, string ReturnsTo, bool IsLocal, IReadOnlyList<string> Areas);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ConnectAnswerRequest(bool? Allow);

public sealed record ConnectAnswerResponse(string Address);

public sealed record AiConnectionResponse(Guid Id, string Tool, Guid StaffId, string? Name, string? Email, DateTimeOffset? ConnectedAt);

// What the Studio needs: the question "may this tool connect?", and the list of connected tools.
public static class ConnectionEndpoints
{
    public const string RequestEnded = "request_ended";
    public const string NoAccess = "no_ai_access";

    private static readonly TimeSpan _answerLifetime = TimeSpan.FromMinutes(1);

    public static IEndpointRouteBuilder MapConnectionEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff")
            .WithTags("Staff AI access")
            .RequireAuthorization(StaffPolicies.StudioAccount)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapGet("/ai-connect/{id:guid}", ReadRequest).WithName("GetConnectRequest").Produces<ConnectRequestResponse>();
        group.MapPost("/ai-connect/{id:guid}", Answer).WithName("AnswerConnectRequest")
            .Produces<ConnectAnswerResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapGet("/ai-connections", List).WithName("ListAiConnections").Produces<IReadOnlyList<AiConnectionResponse>>();
        group.MapDelete("/ai-connections/{id:guid}", End).WithName("EndAiConnection").Produces(StatusCodes.Status204NoContent);
        return endpoints;
    }

    private static async Task<IResult> ReadRequest(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        AiAccessCheck accessCheck,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        var request = await Unanswered(db, id, clock.GetUtcNow()).AsNoTracking().FirstOrDefaultAsync(cancellationToken);
        if (request is null || KnownAiTools.Find(request.ToolId) is not { } tool)
        {
            return Ended();
        }

        var wayBack = new Uri(QueryHelpers.ParseQuery(request.Query)[Parameters.RedirectUri].ToString());
        return TypedResults.Ok(new ConnectRequestResponse(
            tool.Name,
            wayBack.Authority,
            tool.IsNative,
            await accessCheck.AreasOfAsync(user.GetStaffId(), cancellationToken)));
    }

    private static async Task<IResult> Answer(
        Guid id,
        ConnectAnswerRequest answer,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        AiAccessCheck accessCheck,
        TokenService tokens,
        AiSignInOptions options,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        if (answer.Allow is not { } isAllowed)
        {
            return ApiProblem.BadRequest(AiAccessErrors.NothingToChange);
        }

        var staffId = user.GetStaffId();
        if (isAllowed && (await accessCheck.AreasOfAsync(staffId, cancellationToken)).Count == 0)
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "This account has no AI access now.", NoAccess);
        }

        var now = clock.GetUtcNow();
        var secret = tokens.CreateRefreshToken().Token;
        var hash = AuthorizeEndpoints.HashOf(secret);
        // One database step: the first answer counts.
        var answered = await Unanswered(db, id, now).ExecuteUpdateAsync(
            setters => setters
                .SetProperty(request => request.IsAllowed, (bool?)isAllowed)
                .SetProperty(request => request.StaffId, (Guid?)staffId)
                .SetProperty(request => request.AnswerHash, hash)
                .SetProperty(request => request.ExpiresAt, now + _answerLifetime),
            cancellationToken);
        if (answered == 0)
        {
            return Ended();
        }

        var stored = await db.AiConnectRequests.AsNoTracking().FirstAsync(request => request.Id == id, cancellationToken);
        return TypedResults.Ok(new ConnectAnswerResponse(AuthorizeEndpoints.AddressWithAnswer(options, stored, secret)));
    }

    private static async Task<Ok<List<AiConnectionResponse>>> List(ClaimsPrincipal user, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var connections = await VisibleTo(user, db)
            .OrderByDescending(connection => connection.CreationDate)
            .Select(connection => new { connection.Id, Tool = connection.Application!.DisplayName, connection.Subject, connection.CreationDate })
            .ToListAsync(cancellationToken);
        var staffIds = connections.Select(connection => Guid.Parse(connection.Subject!)).Distinct().ToList();
        var people = await db.StaffUsers.AsNoTracking()
            .Where(staff => staffIds.Contains(staff.Id))
            .Select(staff => new { staff.Id, staff.Name, staff.Email })
            .ToDictionaryAsync(staff => staff.Id, cancellationToken);
        return TypedResults.Ok(connections
            .Select(connection => (connection, StaffId: Guid.Parse(connection.Subject!)))
            .Select(row => new AiConnectionResponse(
                row.connection.Id,
                row.connection.Tool!,
                row.StaffId,
                people.GetValueOrDefault(row.StaffId)?.Name,
                people.GetValueOrDefault(row.StaffId)?.Email,
                row.connection.CreationDate is { } at ? new DateTimeOffset(at, TimeSpan.Zero) : null))
            .ToList());
    }

    private static async Task<IResult> End(
        Guid id,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        var mine = VisibleTo(user, db).Where(connection => connection.Id == id);
        var subject = await mine.Select(connection => connection.Subject).FirstOrDefaultAsync(cancellationToken);
        if (subject is null || await AiConnections.EndAsync(mine, cancellationToken) == 0)
        {
            return ApiProblem.Create(StatusCodes.Status404NotFound, "Not found.", AiAccessErrors.NotFound);
        }

        SecurityLog.Add(db, SecurityEvents.AiToolDisconnected, clock.GetUtcNow(), Guid.Parse(subject), user.GetStaffId());
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    private static IQueryable<OpenIddict.EntityFrameworkCore.Models.OpenIddictEntityFrameworkCoreAuthorization<Guid>> VisibleTo(ClaimsPrincipal user, DreamyLearnDbContext db)
    {
        var subject = user.GetStaffId().ToString();
        return user.GetStaffRole() == StaffRole.Admin
            ? AiConnections.Open(db)
            : AiConnections.Open(db).Where(connection => connection.Subject == subject);
    }

    private static IQueryable<AiConnectRequest> Unanswered(DreamyLearnDbContext db, Guid id, DateTimeOffset now) =>
        db.AiConnectRequests.Where(request => request.Id == id && request.IsAllowed == null && request.ExpiresAt > now);

    private static ProblemHttpResult Ended() =>
        ApiProblem.Create(StatusCodes.Status404NotFound, "This request has ended.", RequestEnded);
}
