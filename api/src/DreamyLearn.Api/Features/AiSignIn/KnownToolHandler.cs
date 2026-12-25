using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;
using OpenIddict.Abstractions;
using OpenIddict.Server;
using static OpenIddict.Abstractions.OpenIddictConstants;
using static OpenIddict.Server.OpenIddictServerEvents;

namespace DreamyLearn.Api.Features.AiSignIn;

// Runs before the package's own checks: refuses a tool that is not on our list, and brings the list into the database.
public sealed class KnownToolHandler(IOpenIddictApplicationManager applications, DreamyLearnDbContext db, AiSignInOptions options)
    : IOpenIddictServerHandler<ValidateAuthorizationRequestContext>,
        IOpenIddictServerHandler<ValidateTokenRequestContext>,
        IOpenIddictServerHandler<ValidateRevocationRequestContext>
{
    public const string Scope = "studio";

    public ValueTask HandleAsync(ValidateAuthorizationRequestContext context) => CheckAsync(context, context.Request.ClientId, context.CancellationToken);

    public ValueTask HandleAsync(ValidateTokenRequestContext context) => CheckAsync(context, context.Request.ClientId, context.CancellationToken);

    public ValueTask HandleAsync(ValidateRevocationRequestContext context) => CheckAsync(context, context.Request.ClientId, context.CancellationToken);

    private async ValueTask CheckAsync(BaseValidatingContext context, string? toolId, CancellationToken cancellationToken)
    {
        if (KnownAiTools.Find(toolId) is not { } tool)
        {
            context.Reject(Errors.InvalidClient, "This tool cannot connect.");
            return;
        }

        try
        {
            await StoreAsync(tool, cancellationToken);
        }
        catch (Exception exception) when (exception is DbUpdateException or OpenIddictExceptions.ConcurrencyException or OpenIddictExceptions.ValidationException)
        {
            // Another call stored it at the same moment.
            db.ChangeTracker.Clear();
        }
    }

    private async Task StoreAsync(AiTool tool, CancellationToken cancellationToken)
    {
        var stored = await applications.FindByClientIdAsync(tool.Id, cancellationToken);
        if (stored is null)
        {
            await applications.CreateAsync(Describe(tool), cancellationToken);
            return;
        }

        var current = Describe(tool);
        var waysBack = await applications.GetRedirectUrisAsync(stored, cancellationToken);
        var permissions = await applications.GetPermissionsAsync(stored, cancellationToken);
        if (!current.RedirectUris.Select(uri => uri.OriginalString).ToHashSet().SetEquals(waysBack) || !current.Permissions.SetEquals(permissions))
        {
            await applications.UpdateAsync(stored, current, cancellationToken);
        }
    }

    private OpenIddictApplicationDescriptor Describe(AiTool tool)
    {
        var descriptor = new OpenIddictApplicationDescriptor
        {
            ClientId = tool.Id,
            DisplayName = tool.Name,
            ClientType = ClientTypes.Public,
            // "Native" allows any port at a local address, and nothing else.
            ApplicationType = tool.IsNative ? ApplicationTypes.Native : ApplicationTypes.Web,
            ConsentType = ConsentTypes.Explicit,
        };
        descriptor.RedirectUris.UnionWith(tool.WaysBack);
        descriptor.Permissions.UnionWith(
        [
            Permissions.Endpoints.Authorization,
            Permissions.Endpoints.Token,
            Permissions.Endpoints.Revocation,
            Permissions.GrantTypes.AuthorizationCode,
            Permissions.GrantTypes.RefreshToken,
            Permissions.ResponseTypes.Code,
            Permissions.Prefixes.Scope + Scope,
            Permissions.Prefixes.Resource + options.McpAddress,
        ]);
        return descriptor;
    }
}
