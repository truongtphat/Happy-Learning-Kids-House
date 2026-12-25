using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using Microsoft.AspNetCore;
using Microsoft.AspNetCore.Authorization;
using ModelContextProtocol.AspNetCore.Authentication;
using ModelContextProtocol.Authentication;
using OpenIddict.Server;
using OpenIddict.Validation.AspNetCore;
using static OpenIddict.Abstractions.OpenIddictConstants;
using static OpenIddict.Server.OpenIddictServerEvents;

namespace DreamyLearn.Api.Features.AiSignIn;

public static class AiSignInSetup
{
    // The person behind a connection may use AI access right now.
    public const string ConnectedPolicy = "AiConnected";

    public static readonly TimeSpan AccessTokenLifetime = TimeSpan.FromMinutes(15);
    public static readonly TimeSpan UnusedConnectionLifetime = TimeSpan.FromDays(90);

    private static readonly TimeSpan _codeLifetime = TimeSpan.FromMinutes(1);

    public static IServiceCollection AddAiSignIn(this IServiceCollection services, AiSignInOptions options, bool isDevelopment)
    {
        services.AddSingleton(options);
        services.AddScoped<AiConnections>();
        services.AddScoped<IAuthorizationHandler, AiConnectedHandler>();

        services.AddOpenIddict()
            .AddCore(core => core.UseEntityFrameworkCore().UseDbContext<DreamyLearnDbContext>().ReplaceDefaultEntities<Guid>())
            .AddServer(server =>
            {
                server.SetIssuer(options.Issuer);
                server.SetConfigurationEndpointUris("/.well-known/oauth-authorization-server")
                    .SetAuthorizationEndpointUris(AuthorizeEndpoints.AuthorizePath)
                    .SetTokenEndpointUris(AuthorizeEndpoints.TokenPath)
                    .SetRevocationEndpointUris(AuthorizeEndpoints.RevokePath)
                    // Our tokens are looked up, not read, so nobody needs the public key.
                    .SetJsonWebKeySetEndpointUris(Array.Empty<string>());
                server.AllowAuthorizationCodeFlow().AllowRefreshTokenFlow().RequireProofKeyForCodeExchange();
                server.Configure(settings =>
                {
                    settings.CodeChallengeMethods.Clear();
                    settings.CodeChallengeMethods.Add(CodeChallengeMethods.Sha256);
                    settings.ResponseModes.Clear();
                    settings.ResponseModes.Add(ResponseModes.Query);
                });
                server.RegisterScopes(KnownToolHandler.Scope, Scopes.OfflineAccess).RegisterResources(options.McpAddress);
                server.SetAuthorizationCodeLifetime(_codeLifetime)
                    .SetAccessTokenLifetime(AccessTokenLifetime)
                    .SetRefreshTokenLifetime(UnusedConnectionLifetime)
                    // The default lets a copied token work for 30 more seconds.
                    .SetRefreshTokenReuseLeeway(TimeSpan.Zero);
                // The tools get random values only; what they mean stays in the database.
                server.UseReferenceAccessTokens().UseReferenceRefreshTokens();
                server.AddSigningKey(options.ReadSigningKey()).AddEncryptionKey(options.ReadEncryptionKey());

                var host = server.UseAspNetCore()
                    .EnableAuthorizationEndpointPassthrough()
                    .EnableTokenEndpointPassthrough();
                if (isDevelopment)
                {
                    host.DisableTransportSecurityRequirement();
                }

                server.AddEventHandler<ValidateAuthorizationRequestContext>(handler => handler.UseScopedHandler<KnownToolHandler>().SetOrder(int.MinValue));
                server.AddEventHandler<ValidateTokenRequestContext>(handler => handler.UseScopedHandler<KnownToolHandler>().SetOrder(int.MinValue));
                server.AddEventHandler<ValidateRevocationRequestContext>(handler => handler.UseScopedHandler<KnownToolHandler>().SetOrder(int.MinValue));
                server.AddEventHandler<ValidateTokenRequestContext>(handler => handler.UseScopedHandler<UsedTwiceHandler>().SetOrder(int.MinValue + 1));
                server.AddEventHandler<ApplyAuthorizationResponseContext>(handler => handler.UseInlineHandler(ShowProblem).SetOrder(OpenIddictServerHandlers.Authentication.AttachRedirectUri.Descriptor.Order + 1));
                server.AddEventHandler<HandleConfigurationRequestContext>(handler => handler.UseInlineHandler(Announce).SetOrder(int.MaxValue));
            })
            .AddValidation(validation =>
            {
                validation.UseLocalServer();
                // Only in the header: an address with a token in it ends up in logs and histories.
                validation.UseAspNetCore()
                    .DisableAccessTokenExtractionFromQueryString()
                    .DisableAccessTokenExtractionFromBodyForm();
                validation.AddAudiences(options.McpAddress);
                // Asks the database at each call, so an ended connection is over at once.
                validation.EnableAuthorizationEntryValidation().EnableTokenEntryValidation();
            });

        services.AddAuthentication().AddMcp(mcp =>
        {
            // Checks the token there; its own 401 tells a tool where the sign-in is.
            mcp.ForwardAuthenticate = OpenIddictValidationAspNetCoreDefaults.AuthenticationScheme;
            mcp.ResourceMetadataUri = new Uri($"{options.PublicOrigin}/.well-known/oauth-protected-resource{AiSignInOptions.McpPath}");
            mcp.ResourceMetadata = new ProtectedResourceMetadata
            {
                Resource = options.McpAddress,
                AuthorizationServers = { options.Issuer.AbsoluteUri },
                ScopesSupported = { KnownToolHandler.Scope, Scopes.OfflineAccess },
            };
        });
        services.Configure<AuthorizationOptions>(authorization => authorization.AddPolicy(ConnectedPolicy, policy => policy
            .AddAuthenticationSchemes(McpAuthenticationDefaults.AuthenticationScheme)
            .RequireAuthenticatedUser()
            .AddRequirements(new AiConnectedRequirement())));
        return services;

        // Unknown tool or another way back: a page of ours, and nothing goes to the address that was sent.
        ValueTask ShowProblem(ApplyAuthorizationResponseContext context)
        {
            if (context.Response.Error is not null && string.IsNullOrEmpty(context.RedirectUri))
            {
                context.Transaction.GetHttpRequest()!.HttpContext.Response.Redirect(AuthorizeEndpoints.NotAllowedPage(options));
                context.HandleRequest();
            }

            return default;
        }

        ValueTask Announce(HandleConfigurationRequestContext context)
        {
            // Claude uses its web address as id only when both of these are there.
            context.Metadata["client_id_metadata_document_supported"] = true;
            context.TokenEndpointAuthenticationMethods.Clear();
            context.TokenEndpointAuthenticationMethods.Add(ClientAuthenticationMethods.None);
            // Made from our setting; the package takes them from the Host header.
            context.AuthorizationEndpoint = new Uri(options.Issuer, AuthorizeEndpoints.AuthorizePath);
            context.TokenEndpoint = new Uri(options.Issuer, AuthorizeEndpoints.TokenPath);
            context.RevocationEndpoint = new Uri(options.Issuer, AuthorizeEndpoints.RevokePath);
            return default;
        }
    }
}

public sealed class AiConnectedRequirement : IAuthorizationRequirement;

public sealed class AiConnectedHandler(AiAccessCheck accessCheck) : AuthorizationHandler<AiConnectedRequirement>
{
    protected override async Task HandleRequirementAsync(AuthorizationHandlerContext context, AiConnectedRequirement requirement)
    {
        if ((await accessCheck.AreasOfConnectionAsync(context.User, CancellationToken.None)).Count > 0)
        {
            context.Succeed(requirement);
        }
    }
}
