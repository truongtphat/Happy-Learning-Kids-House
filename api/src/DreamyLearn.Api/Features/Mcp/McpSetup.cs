using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Mcp.Guides;
using DreamyLearn.Api.Features.Mcp.Tools;
using DreamyLearn.Api.Features.Mcp.Tools.Design;
using DreamyLearn.Api.Features.Mcp.Tools.Lessons;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Cors;
using Microsoft.AspNetCore.Http.HttpResults;
using ModelContextProtocol.Protocol;

namespace DreamyLearn.Api.Features.Mcp;

public static class McpSetup
{
    private const string GuestPolicy = "AiGuest";
    private const string PackageLog = "ModelContextProtocol";

    private static readonly string[] _streamMethods = [HttpMethods.Get, HttpMethods.Delete];

    private const string Instructions =
        "You help a person make lessons, pictures and scenes for DreamyLearn, a calm learning app for children aged 6 to 8. "
        + "Everything you make is a draft or a proposal; a person of DreamyLearn reviews and publishes it. "
        + "Start with get_guide. " + ToolAnswer.ContentNote;

    public static IServiceCollection AddAiTools(this IServiceCollection services)
    {
        // The package logs the names a tool sends, which can be any text. ToolGuard logs our mistakes instead.
        services.AddLogging(logging => logging.AddFilter(PackageLog, LogLevel.None));
        services.AddScoped<CallLimits>();
        services.AddScoped<CallRecorder>();
        services.AddScoped<ProposalWriter>();
        services.AddScoped<LessonFinder>();
        services.AddScoped<OpenDraftLimit>();
        services.AddScoped<LessonAnswers>();
        services.Configure<AuthorizationOptions>(authorization => authorization.AddPolicy(GuestPolicy, policy => policy
            .AddAuthenticationSchemes(GuestKeyAuthentication.SchemeName)
            .RequireAuthenticatedUser()));
        services.AddMcpServer(server =>
            {
                server.ServerInfo = new Implementation { Name = "dreamylearn", Title = "DreamyLearn", Version = "1" };
                server.ServerInstructions = Instructions;
            })
            .WithHttpTransport(transport => transport.Stateless = true)
            .WithTools<GuideTools>()
            .WithTools<MyWorkTools>()
            .WithTools<CurriculumTools>()
            .WithTools<LevelTools>()
            .WithTools<LessonReadTools>()
            .WithTools<LessonWriteTools>()
            .WithTools<AudioTools>()
            .WithTools<PictureTools>()
            .WithTools<ArtCornerTools>()
            .WithTools<SceneTools>()
            .WithTools<ProposalTools>()
            .WithResources(GuideResources.All)
            .WithPrompts<LessonPrompts>()
            .WithRequestFilters(filters => filters
                .AddListToolsFilter(ToolGuard.ShowOnlyOwn)
                .AddCallToolFilter(ToolGuard.Guard)
                .AddReadResourceFilter(ToolGuard.GuardReading)
                .AddGetPromptFilter(ToolGuard.GuardReading));
        return services;
    }

    public static IApplicationBuilder UseMcpGate(this IApplicationBuilder app) => app.UseMiddleware<McpGate>();

    // Two addresses, because a guest's 401 must not send the tool to the sign-in. Browsers of other pages get no answer (no CORS).
    public static IEndpointRouteBuilder MapAiTools(this IEndpointRouteBuilder endpoints)
    {
        MapAddress(endpoints, AiSignInOptions.McpPath, AiSignInSetup.ConnectedPolicy);
        MapAddress(endpoints, GuestKeyAuthentication.Address, GuestPolicy);
        return endpoints;
    }

    private static void MapAddress(IEndpointRouteBuilder endpoints, string address, string policy)
    {
        endpoints.MapMcp(address).RequireAuthorization(policy).WithMetadata(new DisableCorsAttribute());
        // A tool asks this way for a stream, which we do not have. Without this answer our default policy says 401,
        // and the tool believes that its sign-in failed.
        endpoints.MapMethods(address, _streamMethods, AnswerNoStream).RequireAuthorization(policy).WithMetadata(new DisableCorsAttribute()).ExcludeFromDescription();
    }

    private static StatusCodeHttpResult AnswerNoStream(HttpResponse response)
    {
        response.Headers.Allow = HttpMethods.Post;
        return TypedResults.StatusCode(StatusCodes.Status405MethodNotAllowed);
    }
}
