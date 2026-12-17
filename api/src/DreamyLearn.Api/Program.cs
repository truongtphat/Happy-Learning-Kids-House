using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Catalog;
using DreamyLearn.Api.Features.Children;
using DreamyLearn.Api.Features.Health;
using DreamyLearn.Api.Features.Sync;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

const int MaxRequestBodyBytes = 256 * 1024;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.ConfigureKestrel(options => options.Limits.MaxRequestBodySize = MaxRequestBodyBytes);
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? (builder.Environment.IsDevelopment()
        ? "Host=localhost;Database=dreamylearn"
        : throw new InvalidOperationException("ConnectionStrings:Default is not configured."));
builder.Services.AddDbContext<DreamyLearnDbContext>(options =>
    options.UseNpgsql(connectionString).UseSnakeCaseNamingConvention());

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
builder.Services.AddSingleton<TokenService>();
builder.Services.AddSingleton<PasswordHasher<ParentAccount>>();
builder.Services.AddSingleton<PasswordHasher<ChildProfile>>();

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
    });

// Deny by default: every endpoint needs a signed-in parent unless it opts out with AllowAnonymous().
builder.Services.AddAuthorization(options =>
    options.FallbackPolicy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());

var app = builder.Build();

// Clients get a ProblemDetails body, never a stack trace.
app.UseExceptionHandler();
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi().AllowAnonymous();
}

app.MapHealthEndpoints();
app.MapCatalogEndpoints();
app.MapAuthEndpoints();
app.MapChildEndpoints();
app.MapSyncEndpoints();

app.Run();

public partial class Program;
