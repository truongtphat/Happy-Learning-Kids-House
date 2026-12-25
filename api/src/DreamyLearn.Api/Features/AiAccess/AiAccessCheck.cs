using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.JsonWebTokens;

namespace DreamyLearn.Api.Features.AiAccess;

// The one place that answers: may this person use AI access now, and for which areas? Asked again at every call.
public sealed class AiAccessCheck(DreamyLearnDbContext db)
{
    public Task<IReadOnlyList<string>> AreasOfAsync(Guid staffId, CancellationToken cancellationToken) =>
        ReadAsync(staffId, _ => true, cancellationToken);

    // For an AI tool's connection: a new password or second step ends it, like every session.
    public Task<IReadOnlyList<string>> AreasOfConnectionAsync(ClaimsPrincipal connection, CancellationToken cancellationToken) =>
        Guid.TryParse(connection.FindFirst(JwtRegisteredClaimNames.Sub)?.Value, out var staffId)
            ? ReadAsync(staffId, connection.IsOfSessionRound, cancellationToken)
            : Task.FromResult<IReadOnlyList<string>>([]);

    private async Task<IReadOnlyList<string>> ReadAsync(Guid staffId, Func<int, bool> isOfRound, CancellationToken cancellationToken)
    {
        var isOn = await db.AiSettings.AnyAsync(settings => settings.AccessOn, cancellationToken);
        if (!isOn)
        {
            return [];
        }

        var person = await db.StaffUsers.AsNoTracking()
            .Where(staff => staff.Id == staffId)
            .Select(staff => new { staff.Role, staff.AccessState, staff.Areas, staff.SessionRound })
            .FirstOrDefaultAsync(cancellationToken);
        return person is null || !isOfRound(person.SessionRound) ? [] : AreasOf(person.Role, person.AccessState, person.Areas);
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
