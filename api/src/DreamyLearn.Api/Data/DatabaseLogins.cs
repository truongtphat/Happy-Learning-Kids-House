using DreamyLearn.Api.Features.AiSignIn;
using Npgsql;

namespace DreamyLearn.Api.Data;

/// <summary>AI tools reach the database with their own login, which has no rights to anything about families.</summary>
public sealed record DatabaseLogins(string Main, string Mcp)
{
    public const string MainName = "Default";
    public const string McpName = "Mcp";

    // PostgreSQL takes 100 connections in all. Together these stay below, and AI tools cannot take those of the apps.
    public const int MainConnections = 70;
    public const int McpConnections = 20;

    private const string PoolSize = "Maximum Pool Size";

    public static DatabaseLogins Read(IConfiguration configuration, bool isDevelopment)
    {
        var main = configuration.GetConnectionString(MainName)
            ?? (isDevelopment ? "Host=localhost;Database=dreamylearn" : throw Missing(MainName));
        var mcp = configuration.GetConnectionString(McpName) ?? (isDevelopment ? main : throw Missing(McpName));
        return new DatabaseLogins(WithAtMost(MainConnections, main), WithAtMost(McpConnections, mcp));
    }

    public string For(HttpContext? call) =>
        call is not null && AiSignInOptions.IsForAiTools(call.Request.Path) ? Mcp : Main;

    private static string WithAtMost(int connections, string connectionString)
    {
        var settings = new NpgsqlConnectionStringBuilder(connectionString);
        if (!settings.ShouldSerialize(PoolSize))
        {
            settings.MaxPoolSize = connections;
        }

        return settings.ConnectionString;
    }

    private static InvalidOperationException Missing(string name) => new($"ConnectionStrings:{name} is not configured.");
}
