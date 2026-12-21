using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Auth;

public static class AccountExistsValidator
{
    // A signed token outlives its account (for example after deletion); reject it once the row is gone.
    public static async Task ValidateAsync(TokenValidatedContext context)
    {
        var principal = context.Principal ?? new ClaimsPrincipal();
        var db = context.HttpContext.RequestServices.GetRequiredService<DreamyLearnDbContext>();
        var cancellationToken = context.HttpContext.RequestAborted;

        var exists = principal.FindFirst(AccountClaims.Account)?.Value switch
        {
            var kind when kind == AccountClaims.ValueOf(AccountKind.Parent) =>
                await ParentExistsAsync(principal.GetParentId(), db, cancellationToken),
            var kind when kind == AccountClaims.ValueOf(AccountKind.Staff) =>
                await db.StaffUsers.AnyAsync(staff => staff.Id == principal.GetStaffId(), cancellationToken),
            _ => false,
        };

        if (!exists)
        {
            context.Fail("The account no longer exists.");
        }
    }

    private static Task<bool> ParentExistsAsync(Guid parentId, DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        db.ParentAccounts.AnyAsync(parent => parent.Id == parentId, cancellationToken);
}
