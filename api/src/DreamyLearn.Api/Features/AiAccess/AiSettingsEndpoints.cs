using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

public static class AiSettingsEndpoints
{
    private const int MaxLogEntries = 200;

    public static IEndpointRouteBuilder MapAiSettingsEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/ai-access")
            .WithTags("Staff AI access")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapGet("/settings", Read).WithName("GetAiSettings").Produces<AiSettingsResponse>();
        group.MapPut("/settings", Save).WithName("SaveAiSettings")
            .Produces<AiSettingsResponse>()
            .ProducesProblem(StatusCodes.Status400BadRequest);
        group.MapGet("/log", ReadLog).WithName("GetSecurityLog").Produces<IReadOnlyList<SecurityEventResponse>>();

        return endpoints;
    }

    private static async Task<Ok<AiSettingsResponse>> Read(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var settings = await db.AiSettings.AsNoTracking().FirstOrDefaultAsync(cancellationToken) ?? new AiSettings();
        return TypedResults.Ok(new AiSettingsResponse(settings.AccessOn, settings.RequestsOn));
    }

    private static async Task<IResult> Save(
        AiSettingsRequest request,
        ClaimsPrincipal user,
        DreamyLearnDbContext db,
        TimeProvider clock,
        CancellationToken cancellationToken)
    {
        if (request is not { AccessOn: { } accessOn, RequestsOn: { } requestsOn })
        {
            return ApiProblem.BadRequest(AiAccessErrors.NothingToChange);
        }

        // Turning everything off must always be quick; only leaving something on needs the password again.
        if ((accessOn || requestsOn) && !FreshPassword.IsFresh(user, clock.GetUtcNow()))
        {
            return FreshPassword.Problem();
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        await db.Database.ExecuteSqlAsync(
            $"""
            INSERT INTO ai_settings (id, access_on, requests_on) VALUES ({AiSettings.OnlyId}, {accessOn}, {requestsOn})
            ON CONFLICT (id) DO UPDATE SET access_on = excluded.access_on, requests_on = excluded.requests_on
            """,
            cancellationToken);
        var detail = $"access {OnOrOff(accessOn)}, requests {OnOrOff(requestsOn)}";
        SecurityLog.Add(db, SecurityEvents.SettingsChanged, clock.GetUtcNow(), byId: user.GetStaffId(), detail: detail);
        await db.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);

        return TypedResults.Ok(new AiSettingsResponse(accessOn, requestsOn));
    }

    private static async Task<Ok<List<SecurityEventResponse>>> ReadLog(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        TypedResults.Ok(await db.SecurityEvents
            .OrderByDescending(entry => entry.At)
            .Take(MaxLogEntries)
            .Select(entry => new SecurityEventResponse(entry.At, entry.Kind, entry.StaffId, entry.ById, entry.Detail))
            .ToListAsync(cancellationToken));

    private static string OnOrOff(bool isOn) => isOn ? "on" : "off";
}
