using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using Microsoft.EntityFrameworkCore;
using OpenIddict.Abstractions;
using OpenIddict.Server;
using static OpenIddict.Abstractions.OpenIddictConstants;
using static OpenIddict.Server.OpenIddictServerEvents;

namespace DreamyLearn.Api.Features.AiSignIn;

// A code or refresh token that comes a second time was copied. We cannot tell who has the copy, so the connection ends.
// The package itself refuses the call right after this.
public sealed class UsedTwiceHandler(IOpenIddictTokenManager tokens, DreamyLearnDbContext db, TimeProvider clock)
    : IOpenIddictServerHandler<ValidateTokenRequestContext>
{
    public const string LogDetail = "used_twice";

    public async ValueTask HandleAsync(ValidateTokenRequestContext context)
    {
        if ((context.Request.Code ?? context.Request.RefreshToken) is not { Length: > 0 } secret)
        {
            return;
        }

        var cancellationToken = context.CancellationToken;
        var token = await tokens.FindByReferenceIdAsync(secret, cancellationToken);
        if (token is null
            || !await tokens.HasStatusAsync(token, Statuses.Redeemed, cancellationToken)
            || !Guid.TryParse(await tokens.GetAuthorizationIdAsync(token, cancellationToken), out var connectionId))
        {
            return;
        }

        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToEndAccessAsync(db, cancellationToken);
        if (await AiConnections.EndAsync(AiConnections.Open(db).Where(connection => connection.Id == connectionId), cancellationToken) > 0)
        {
            var staffId = Guid.Parse((await tokens.GetSubjectAsync(token, cancellationToken))!);
            SecurityLog.Add(db, SecurityEvents.AiToolDisconnected, clock.GetUtcNow(), staffId, detail: LogDetail);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
    }
}
