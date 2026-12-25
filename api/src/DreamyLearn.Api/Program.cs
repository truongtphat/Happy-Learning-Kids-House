using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Access;
using DreamyLearn.Api.Features.Account;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Curriculum;
using DreamyLearn.Api.Features.Children;
using DreamyLearn.Api.Features.Drafting;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.Health;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Mcp;
using DreamyLearn.Api.Features.Mcp.Usage;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Pictures;
using DreamyLearn.Api.Features.Media.Uploads;
using DreamyLearn.Api.Features.Metrics;
using DreamyLearn.Api.Features.Packs;
using DreamyLearn.Api.Features.Paths;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using DreamyLearn.Api.Features.Summary;
using DreamyLearn.Api.Features.Sync;
using DreamyLearn.Api.Features.Tts;
using DreamyLearn.Api.Features.Voices;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

const int MaxRequestBodyBytes = 256 * 1024;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = MaxRequestBodyBytes;
    options.AddServerHeader = false;
});
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();
// A request that cannot be read is the caller's mistake (400), in development too: tests and production then see the same.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = false);

// Only the Cloudflare Tunnel container can reach the API port (the deploy keeps it unpublished), so its forwarded client IP is trusted.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});
builder.Services.AddApiRateLimiting();
builder.Services.AddStaffLoginRateLimit();
builder.Services.AddDraftingRateLimit();

var corsOrigins = CorsSettings.ResolveOrigins(
    builder.Configuration.GetSection(CorsOptions.SectionName).Get<CorsOptions>()?.AllowedOrigins,
    builder.Environment.IsDevelopment());
if (corsOrigins.Count > 0)
{
    builder.Services.AddKidsCors(corsOrigins);
}

builder.Services.AddSingleton(DatabaseLogins.Read(builder.Configuration, builder.Environment.IsDevelopment()));
builder.Services.AddHttpContextAccessor();
builder.Services.AddDbContext<DreamyLearnDbContext>((services, options) => options
    .UseNpgsql(services.GetRequiredService<DatabaseLogins>().For(services.GetRequiredService<IHttpContextAccessor>().HttpContext))
    .UseSnakeCaseNamingConvention());

var authOptions = builder.Configuration.GetSection(AuthOptions.SectionName).Get<AuthOptions>() ?? new AuthOptions();
if (string.IsNullOrEmpty(authOptions.SigningKey))
{
    if (!builder.Environment.IsDevelopment())
    {
        throw new InvalidOperationException("Jwt:SigningKey is not configured.");
    }

    // Development only: tokens stop validating when the process restarts.
    authOptions.SigningKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));
}

builder.Services.AddSingleton(Options.Create(authOptions));
var secondStepOptions = builder.Configuration.GetSection(SecondStepOptions.SectionName).Get<SecondStepOptions>() ?? new SecondStepOptions();
secondStepOptions.Required |= !builder.Environment.IsDevelopment();
if (secondStepOptions.Required && string.IsNullOrEmpty(secondStepOptions.Key))
{
    throw new InvalidOperationException("SecondStep:Key is not configured.");
}

builder.Services.AddSingleton(Options.Create(secondStepOptions));
// Made here, so a wrong key stops the start and not the first sign-in.
builder.Services.AddSingleton(new SecretBox(Options.Create(secondStepOptions)));
builder.Services.AddSingleton<SecondStepTickets>();
builder.Services.AddScoped<SecondStepStore>();
builder.Services.AddScoped<StaffSessions>();
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<SignInLimiter>();
builder.Services.AddHostedService<ExpiredSessionCleanup>();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<LearningGoals>();
builder.Services.AddSingleton<IMediaStorage>(_ => new LocalMediaStorage(builder.Configuration["Media:LocalRoot"] ?? LocalMediaStorage.DefaultRoot));
builder.Services.AddSingleton<ITextToSpeech, UnconfiguredTextToSpeech>();
builder.Services.AddSingleton<IAudioEncoder, PassthroughAudioEncoder>();
builder.Services.AddSingleton<ILessonDrafter, UnconfiguredLessonDrafter>();
builder.Services.AddScoped<TtsGenerator>();
builder.Services.AddSingleton<IPackSourceReader>(_ => new LocalPackSourceReader(builder.Configuration["Media:LocalRoot"] ?? LocalMediaStorage.DefaultRoot));
builder.Services.AddScoped<PackBuilder>();
builder.Services.AddScoped<CatalogPublisher>();
builder.Services.AddScoped<ArtCornerPublisher>();
builder.Services.AddScoped<ScenePublisher>();
builder.Services.AddScoped<AiAccessCheck>();
builder.Services.AddScoped<LessonPublicationService>();
builder.Services.AddScoped<LessonDraftService>();
builder.Services.AddScoped<LessonReadiness>();
builder.Services.AddScoped<LessonVersionReader>();
builder.Services.AddScoped<LevelService>();
builder.Services.AddProposals();
builder.Services.AddSingleton<PasswordHasher<ParentAccount>>();
builder.Services.AddSingleton<PasswordHasher<ChildProfile>>();
builder.Services.AddSingleton<PasswordHasher<StaffUser>>();

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = authOptions.Issuer,
            ValidateAudience = true,
            ValidAudience = authOptions.Audience,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(authOptions.SigningKey)),
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                // Sessions of parents and staff mean nothing there, and that database login cannot check them.
                if (AiSignInOptions.IsForAiTools(context.Request.Path))
                {
                    context.NoResult();
                }

                return Task.CompletedTask;
            },
            OnTokenValidated = AccountExistsValidator.ValidateAsync,
        };
    })
    .AddScheme<AuthenticationSchemeOptions, GuestKeyAuthentication>(GuestKeyAuthentication.SchemeName, configureOptions: null);

var aiSignInOptions = AiSignInOptions.Read(builder.Configuration, builder.Environment.IsDevelopment());
builder.Services.AddAiSignIn(aiSignInOptions, builder.Environment.IsDevelopment());
builder.Services.AddAiTools();
builder.Services.AddSingleton<PictureCleaner>();
builder.Services.AddScoped<PictureUploads>();

// Deny by default: every endpoint needs a signed-in parent unless it opts out with AllowAnonymous().
builder.Services.AddAuthorization(StaffPolicies.Configure);

var app = builder.Build();

if (args is [CatalogImporter.Command, var contentDirectory])
{
    return await ImportCommand.RunAsync(app.Services, contentDirectory);
}

if (args is [CreateStaffCommand.Name, var staffEmail, var staffRole])
{
    return await CreateStaffCommand.RunAsync(app.Services, staffEmail, staffRole);
}

if (args is [ResetSecondStepCommand.Name, var resetEmail])
{
    return await ResetSecondStepCommand.RunAsync(app.Services, resetEmail);
}

if (args is [McpLoginCommand.Name])
{
    return await McpLoginCommand.RunAsync(app.Services);
}

app.UseForwardedHeaders();
// Clients get a ProblemDetails body, never a stack trace.
app.UseExceptionHandler();
app.UseSecurityHeaders(app.Environment.IsDevelopment());
if (corsOrigins.Count > 0)
{
    app.UseCors(CorsSettings.PolicyName);
}

app.UseMcpGate();
app.UseAuthentication();
app.UseRateLimiter();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.MapHealthEndpoints();
app.MapCatalogEndpoints();
app.MapAuthEndpoints();
app.MapStaffAuthEndpoints();
app.MapSecondStepEndpoints();
app.MapLessonEndpoints();
app.MapLessonInboxEndpoints();
app.MapLevelEndpoints();
app.MapGoalEndpoints();
app.MapVoiceEndpoints();
app.MapChildEndpoints();
app.MapAccessEndpoints();
app.MapDeviceEndpoints();
app.MapPathEndpoints();
app.MapSyncEndpoints();
app.MapSummaryEndpoints();
app.MapAccountEndpoints();
app.MapMediaEndpoints();
app.MapTtsEndpoints();
app.MapPackEndpoints();
app.MapDraftingEndpoints();
app.MapMetricsEndpoints();
app.MapArtCornerEndpoints();
app.MapSceneEndpoints();
app.MapSceneUseEndpoints();
app.MapProposalEndpoints();
app.MapAccessRequestEndpoints();
app.MapPeopleEndpoints();
app.MapPasswordResetEndpoints();
app.MapGuestEndpoints();
app.MapAiSettingsEndpoints();
app.MapAuthorizeEndpoints();
app.MapConnectionEndpoints();
app.MapUsageEndpoints();
app.MapAiTools();
app.MapPictureUploads();

app.Run();
return 0;

public partial class Program;
