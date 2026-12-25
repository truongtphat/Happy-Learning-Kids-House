using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;
using OpenIddict.Abstractions;

namespace DreamyLearn.Api.Features.AiAccess;

public sealed record AiPerson(StaffRole Role, IReadOnlyList<string> Areas);

// The one place that answers: may this person use AI access now, and for which areas? Asked again at every call.
public sealed class AiAccessCheck(DreamyLearnDbContext db)
{
    public async Task<IReadOnlyList<string>> AreasOfAsync(Guid staffId, CancellationToken cancellationToken) =>
        (await ReadAsync(staffId, _ => true, cancellationToken))?.Areas ?? [];

    // For an AI tool's connection: a new password or second step ends it, like every session.
    public async Task<IReadOnlyList<string>> AreasOfConnectionAsync(ClaimsPrincipal connection, CancellationToken cancellationToken) =>
        (await FindPersonAsync(connection, cancellationToken))?.Areas ?? [];

    /// <summary>The person behind a connection or a guest key, or null when the access has ended.</summary>
    public Task<AiPerson?> FindPersonAsync(ClaimsPrincipal caller, CancellationToken cancellationToken) =>
        Guid.TryParse(caller.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var staffId)
            // A guest has no session; the key itself was checked at sign-in.
            ? ReadAsync(staffId, caller.FindStaffRole() == StaffRole.Guest ? _ => true : caller.IsOfSessionRound, cancellationToken)
            : Task.FromResult<AiPerson?>(null);

    /// <summary>Whether this very connection or key still exists. Signing in checks it too; this is for a call that is already running.</summary>
    public Task<bool> IsStillOpenAsync(ClaimsPrincipal caller, CancellationToken cancellationToken) =>
        Guid.TryParse(caller.FindFirst(GuestKeyAuthentication.KeyClaim)?.Value, out var keyId)
            ? db.GuestKeys.AnyAsync(key => key.Id == keyId && key.EndedAt == null, cancellationToken)
            : Guid.TryParse(caller.GetAuthorizationId(), out var connectionId)
                ? AiConnections.Open(db).AnyAsync(connection => connection.Id == connectionId, cancellationToken)
                : Task.FromResult(false);

    private async Task<AiPerson?> ReadAsync(Guid staffId, Func<int, bool> isOfRound, CancellationToken cancellationToken)
    {
        var isOn = await db.AiSettings.AnyAsync(settings => settings.AccessOn, cancellationToken);
        if (!isOn)
        {
            return null;
        }

        var person = await db.StaffUsers.AsNoTracking()
            .Where(staff => staff.Id == staffId)
            .Select(staff => new { staff.Role, staff.AccessState, staff.Areas, staff.SessionRound })
            .FirstOrDefaultAsync(cancellationToken);
        return person is null || !isOfRound(person.SessionRound)
            ? null
            : new AiPerson(person.Role, AreasOf(person.Role, person.AccessState, person.Areas));
    }

    // Empty means no access. Named one by one, so a new role gets nothing until someone decides it.
    public static IReadOnlyList<string> AreasOf(StaffRole role, AccessState? state, IReadOnlyList<string> areas) => role switch
    {
        StaffRole.Admin => AiAreas.All,
        StaffRole.Author or StaffRole.Reviewer when state is not AccessState.Paused => areas,
        StaffRole.Contributor or StaffRole.Guest when state is AccessState.Approved => areas,
        _ => [],
    };
}
