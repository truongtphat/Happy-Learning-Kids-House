using DreamyLearn.Api.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Npgsql;

namespace DreamyLearn.Api.Tests.Data;

public sealed class DatabaseLoginsTests
{
    private const string Main = "Host=db;Username=owner";
    private const string Mcp = "Host=db;Username=tools";

    [Theory]
    [InlineData("/mcp", "tools")]
    [InlineData("/MCP/guest", "tools")]
    [InlineData("/mcpx", "owner")]
    [InlineData("/children", "owner")]
    public void OnlyAiToolsGetTheRestrictedLogin(string path, string expected)
    {
        var logins = Read(Main, Mcp);

        Assert.Equal(expected, new NpgsqlConnectionStringBuilder(logins.For(new DefaultHttpContext { Request = { Path = path } })).Username);
        Assert.Equal("owner", new NpgsqlConnectionStringBuilder(logins.For(null)).Username);
    }

    [Fact]
    public void TogetherTheyLeaveRoomOnTheServer()
    {
        var logins = Read(Main, Mcp + ";Maximum Pool Size=5");

        Assert.Equal(DatabaseLogins.MainConnections, new NpgsqlConnectionStringBuilder(logins.Main).MaxPoolSize);
        Assert.Equal(5, new NpgsqlConnectionStringBuilder(logins.Mcp).MaxPoolSize);
        Assert.InRange(DatabaseLogins.MainConnections + DatabaseLogins.McpConnections, 1, 97);
    }

    [Fact]
    public void OnlineBothAreNeeded()
    {
        Assert.Throws<InvalidOperationException>(() => Read(Main, null));
        Assert.Throws<InvalidOperationException>(() => Read(null, Mcp));
    }

    private static DatabaseLogins Read(string? main, string? mcp) => DatabaseLogins.Read(
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["ConnectionStrings:Default"] = main, ["ConnectionStrings:Mcp"] = mcp })
            .Build(),
        isDevelopment: false);
}
