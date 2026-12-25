using System.Collections.Immutable;
using System.Globalization;
using System.Security.Claims;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;
using OpenIddict.Abstractions;
using OpenIddict.EntityFrameworkCore.Models;
using static OpenIddict.Abstractions.OpenIddictConstants;

namespace DreamyLearn.Api.Features.AiSignIn;

// A connection is one row, the package's "authorization". Every token belongs to it: when it ends, they all do.
public sealed class AiConnections(
    IOpenIddictApplicationManager applications,
    IOpenIddictAuthorizationManager authorizations,
    AiSignInOptions options)
{
    private const string AuthenticationType = "AiConnection";

    public async Task<ClaimsPrincipal> StartAsync(StaffUser staff, AiTool tool, CancellationToken cancellationToken)
    {
        var application = await applications.FindByClientIdAsync(tool.Id, cancellationToken)
            ?? throw new InvalidOperationException("The tool is not stored.");
        var principal = Describe(staff);
        var connection = await authorizations.CreateAsync(
            principal,
            staff.Id.ToString(),
            (await applications.GetIdAsync(application, cancellationToken))!,
            AuthorizationTypes.Permanent,
            principal.GetScopes(),
            cancellationToken);
        principal.SetAuthorizationId(await authorizations.GetIdAsync(connection, cancellationToken));
        return principal;
    }

    public static IQueryable<OpenIddictEntityFrameworkCoreAuthorization<Guid>> Open(DreamyLearnDbContext db) =>
        db.Set<OpenIddictEntityFrameworkCoreAuthorization<Guid>>().Where(connection => connection.Status == Statuses.Valid);

    public static Task<int> EndAsync(IQueryable<OpenIddictEntityFrameworkCoreAuthorization<Guid>> connections, CancellationToken cancellationToken) =>
        connections.ExecuteUpdateAsync(setters => setters.SetProperty(connection => connection.Status, Statuses.Revoked), cancellationToken);

    public static Task<int> EndAllOfAsync(DreamyLearnDbContext db, Guid staffId, CancellationToken cancellationToken)
    {
        var subject = staffId.ToString();
        return EndAsync(Open(db).Where(connection => connection.Subject == subject), cancellationToken);
    }

    private ClaimsPrincipal Describe(StaffUser staff)
    {
        var identity = new ClaimsIdentity(AuthenticationType, Claims.Name, Claims.Role);
        identity.SetClaim(Claims.Subject, staff.Id.ToString());
        identity.SetClaim(AccountClaims.SessionRound, staff.SessionRound.ToString(CultureInfo.InvariantCulture));
        // Always the same, whatever the tool asked for. What the person may do is read at each call.
        identity.SetScopes(ImmutableArray.Create(KnownToolHandler.Scope, Scopes.OfflineAccess));
        identity.SetResources(options.McpAddress);
        identity.SetDestinations(static _ => [Destinations.AccessToken]);
        return new ClaimsPrincipal(identity);
    }
}
