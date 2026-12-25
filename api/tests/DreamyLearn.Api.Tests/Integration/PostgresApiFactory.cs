using System.Security.Cryptography;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Mcp;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Testcontainers.PostgreSql;

namespace DreamyLearn.Api.Tests.Integration;

[CollectionDefinition("postgres")]
public sealed class PostgresFixtureGroup : ICollectionFixture<PostgresApiFactory>;

public sealed class PostgresApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    private const string PostgresImage = "postgres:17-alpine";
    private const int SigningKeyBytes = 48;
    private const string TestPermitsPerMinute = "5000";

    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder(PostgresImage)
        // Several copies of the API share this server, each with its own connections.
        .WithCommand("-c", "max_connections=400").Build();
    private readonly string _signingKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(SigningKeyBytes));

    private readonly string _mcpPassword = Convert.ToHexString(RandomNumberGenerator.GetBytes(16));
    private readonly string _secondStepKey = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));

    public string ConnectionString => _container.GetConnectionString();

    public string McpConnectionString => new NpgsqlConnectionStringBuilder(ConnectionString)
    {
        Username = "dreamylearn_mcp",
        Password = _mcpPassword,
    }.ConnectionString;

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("ConnectionStrings:Default", _container.GetConnectionString());
        builder.UseSetting("ConnectionStrings:Mcp", McpConnectionString);
        builder.UseSetting("Jwt:SigningKey", _signingKey);
        builder.UseSetting("SecondStep:Key", _secondStepKey);
        builder.UseSetting("AiSignIn:PublicOrigin", "https://localhost");
        builder.UseSetting("AiSignIn:StudioOrigin", "https://studio.example.com");
        builder.UseSetting("RateLimiting:AuthPermitPerMinute", TestPermitsPerMinute);
        // The tests replay a token at once and expect what a late copy gets; Security/RefreshRaceTests uses the real ten seconds.
        builder.UseSetting("Jwt:RefreshReuseGraceSeconds", "0");
        builder.UseSetting("RateLimiting:GlobalPermitPerMinute", TestPermitsPerMinute);
    }

    public async ValueTask InitializeAsync()
    {
        await _container.StartAsync();

        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        await db.Database.MigrateAsync();
        await McpLoginCommand.PrepareAsync(db, McpConnectionString, TestContext.Current.CancellationToken);
        await ApiTestClient.SeedCatalogAsync(Services);
    }

    public override async ValueTask DisposeAsync()
    {
        await base.DisposeAsync();
        await _container.DisposeAsync();
    }
}
