using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;
using OpenIddict.EntityFrameworkCore.Models;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace DreamyLearn.Api.Features.AiSignIn;

public static class AiSignInCleanup
{
    // A connection has no token between "Allow" and its first one.
    private static readonly TimeSpan _keepWithoutToken = TimeSpan.FromHours(1);

    // Used but not yet expired tokens stay: they show that one was copied.
    public static async Task DeleteOldAsync(DreamyLearnDbContext db, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var at = now.UtcDateTime;
        var madeBefore = (now - _keepWithoutToken).UtcDateTime;
        await db.AiConnectRequests.Where(request => request.ExpiresAt < now).ExecuteDeleteAsync(cancellationToken);
        await db.Set<OpenIddictEntityFrameworkCoreToken<Guid>>()
            .Where(token => token.ExpirationDate < at || token.Authorization!.Status != Statuses.Valid)
            .ExecuteDeleteAsync(cancellationToken);
        await db.Set<OpenIddictEntityFrameworkCoreAuthorization<Guid>>()
            .Where(connection => connection.CreationDate < madeBefore && !connection.Tokens.Any())
            .ExecuteDeleteAsync(cancellationToken);
    }
}
