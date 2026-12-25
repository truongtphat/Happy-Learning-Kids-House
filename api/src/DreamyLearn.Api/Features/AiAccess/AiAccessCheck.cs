using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

// The one place that answers: may this person use AI access now, and for which areas? Asked again at every call.
public sealed class AiAccessCheck(DreamyLearnDbContext db)
{
    public async Task<IReadOnlyList<string>> AreasOfAsync(Guid staffId, CancellationToken cancellationToken)
    {
        var isOn = await db.AiSettings.AnyAsync(settings => settings.AccessOn, cancellationToken);
        if (!isOn)
        {
            return [];
        }

        var person = await db.StaffUsers.AsNoTracking()
            .Where(staff => staff.Id == staffId)
            .Select(staff => new { staff.Role, staff.AccessState, staff.Areas })
            .FirstOrDefaultAsync(cancellationToken);
        return person is null ? [] : AreasOf(person.Role, person.AccessState, person.Areas);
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
