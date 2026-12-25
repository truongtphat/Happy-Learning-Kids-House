using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Features.Auth;

public static class AccountExistsValidator
{
    private const string AccountGone = "The account no longer exists.";

    // A signed token outlives its account and its role: reject it once the row is gone, and take the role from the database.
    public static async Task ValidateAsync(TokenValidatedContext context)
    {
        var principal = context.Principal ?? new ClaimsPrincipal();
        var db = context.HttpContext.RequestServices.GetRequiredService<DreamyLearnDbContext>();
        var cancellationToken = context.HttpContext.RequestAborted;
        var kind = principal.FindFirst(AccountClaims.Account)?.Value;

        if (kind == AccountClaims.ValueOf(AccountKind.Staff))
        {
            await UseStoredRoleAsync(context, principal, db, cancellationToken);
            return;
        }

        if (kind != AccountClaims.ValueOf(AccountKind.Parent)
            || !await ParentExistsAsync(principal.GetParentId(), db, cancellationToken))
        {
            context.Fail(AccountGone);
        }
    }

    private static async Task UseStoredRoleAsync(
        TokenValidatedContext context,
        ClaimsPrincipal principal,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var staffId = principal.GetStaffId();
        var stored = await db.StaffUsers
            .Where(staff => staff.Id == staffId)
            .Select(staff => new { staff.Role, staff.AccessState, staff.SessionRound, IsSetUp = db.SecondSteps.Any(step => step.StaffId == staff.Id && step.Secret != null) })
            .FirstOrDefaultAsync(cancellationToken);
        var options = context.HttpContext.RequestServices.GetRequiredService<IOptions<SecondStepOptions>>().Value;
        if (stored is null
            || !principal.IsOfSessionRound(stored.SessionRound)
            || SecondStepRules.IsMissing(stored.Role, stored.IsSetUp, options.Required))
        {
            context.Fail(AccountGone);
            return;
        }

        principal.ReplaceStaffRole(stored.Role, stored.AccessState);
    }

    private static Task<bool> ParentExistsAsync(Guid parentId, DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        db.ParentAccounts.AnyAsync(parent => parent.Id == parentId, cancellationToken);
}
