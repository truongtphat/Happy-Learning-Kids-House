using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Auth;

public sealed record PasswordCheckResult(ParentAccount? Parent, IResult? Problem);

// Sensitive actions ask for the password again: a signed-in device may be in a child's hands.
public static class ParentPasswordCheck
{
    private const string InvalidCredentials = "invalid_credentials";

    public static async Task<PasswordCheckResult> VerifyAsync(
        DreamyLearnDbContext db,
        PasswordHasher<ParentAccount> passwordHasher,
        Guid parentId,
        string? password,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrEmpty(password))
        {
            return new PasswordCheckResult(null, ApiProblem.BadRequest(AuthRequestValidator.MissingCredentials));
        }

        var parent = await db.ParentAccounts.FirstOrDefaultAsync(account => account.Id == parentId, cancellationToken);
        if (parent is null)
        {
            return new PasswordCheckResult(null, TypedResults.Unauthorized());
        }

        return passwordHasher.VerifyHashedPassword(parent, parent.PasswordHash, password) == PasswordVerificationResult.Failed
            ? new PasswordCheckResult(null, ApiProblem.Create(StatusCodes.Status401Unauthorized, "Invalid credentials.", InvalidCredentials))
            : new PasswordCheckResult(parent, null);
    }
}
