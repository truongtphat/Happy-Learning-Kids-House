using System.Collections.Concurrent;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using ModelContextProtocol.Client;
using ModelContextProtocol.Protocol;

namespace DreamyLearn.Api.Tests.Mcp;

/// <summary>The API with a clock that stands still, the test tools, and an admin who has turned AI access on.</summary>
public sealed class McpTestHost : IAsyncDisposable
{
    private const string Origin = "https://localhost";

    private readonly PostgresApiFactory _factory;
    private readonly AiToolClient _signIn;

    private McpTestHost(PostgresApiFactory factory, string? mediaRoot)
    {
        _factory = factory;
        App = factory.WithWebHostBuilder(builder =>
        {
            if (mediaRoot is not null)
            {
                builder.UseSetting("Media:LocalRoot", mediaRoot);
            }

            builder.ConfigureLogging(logging => logging.AddProvider(Logs));
            builder.ConfigureTestServices(services =>
            {
                services.AddSingleton<TimeProvider>(Clock);
                services.AddMcpServer().WithTools<TestTools>();
            });
        });
        _signIn = new AiToolClient(App);
    }

    public WebApplicationFactory<Program> App { get; }

    public StoppedClock Clock { get; } = new();

    public LogText Logs { get; } = new();

    public HttpClient Admin { get; private set; } = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public static async Task<McpTestHost> StartAsync(PostgresApiFactory factory, string? mediaRoot = null)
    {
        var host = new McpTestHost(factory, mediaRoot);
        host.Admin = await StaffTestAccounts.SignInAsync(host.App, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        await AiAccessClient.SetAsync(host.Admin, accessOn: true, requestsOn: false);
        return host;
    }

    public async ValueTask DisposeAsync()
    {
        _signIn.Dispose();
        Admin.Dispose();
        await App.DisposeAsync();
        Logs.Dispose();
    }

    /// <summary>A new person with a signed-in Studio and a connected AI tool.</summary>
    public async Task<(Guid Id, HttpClient Studio, McpClient Tool)> ConnectAsync(StaffRole role, string saidName = "test", params string[] areas)
    {
        var account = await StaffTestAccounts.SeedAsync(_factory, role, role == StaffRole.Contributor ? AccessState.Approved : null);
        await ApiTestClient.QueryDatabaseAsync(_factory, async db =>
        {
            (await db.StaffUsers.FindAsync([account.Id], Token))!.Areas = areas;
            return await db.SaveChangesAsync(Token);
        });
        var studio = await StaffTestAccounts.SignInAsync(App, account);
        var tokens = await _signIn.ConnectAsync(studio);
        return (account.Id, studio, await OpenAsync("/mcp", tokens.Access, saidName));
    }

    /// <summary>A new guest whose key is for scenes.</summary>
    public async Task<(string Key, McpClient Tool)> AddGuestAsync(string saidName = "test")
    {
        var guest = await AiAccessClient.AddGuestAsync(Admin);
        return (guest.Key, await OpenAsync("/mcp/guest", guest.Key, saidName));
    }

    public Task<McpClient> OpenAsync(string address, string credential, string saidName)
    {
        var transport = new HttpClientTransport(
            new HttpClientTransportOptions
            {
                Endpoint = new Uri(Origin + address),
                TransportMode = HttpTransportMode.StreamableHttp,
                AdditionalHeaders = new Dictionary<string, string> { ["Authorization"] = $"Bearer {credential}" },
            },
            App.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri(Origin), AllowAutoRedirect = false, HandleCookies = false }),
            ownsHttpClient: true);
        return McpClient.CreateAsync(
            transport,
            new McpClientOptions { ClientInfo = new Implementation { Name = saidName, Version = "1" } },
            cancellationToken: Token);
    }
}

public static class McpTestClientExtensions
{
    public static async Task<JsonElement> AskAsync(this McpClient tool, string name, object? arguments = null)
    {
        var values = arguments is null
            ? null
            : JsonSerializer.SerializeToElement(arguments).EnumerateObject().ToDictionary(field => field.Name, field => (object?)field.Value);
        var answer = await tool.CallToolAsync(name, values, cancellationToken: TestContext.Current.CancellationToken);
        Assert.NotNull(answer.StructuredContent);
        return answer.StructuredContent.Value;
    }

    /// <summary>The code of a problem, or null when the call worked.</summary>
    public static async Task<string?> CodeAsync(this McpClient tool, string name, object? arguments = null) =>
        (await tool.AskAsync(name, arguments)).TryGetProperty("error", out var code) ? code.GetString() : null;
}

public sealed class StoppedClock : TimeProvider
{
    private const long Minute = TimeSpan.TicksPerMinute;

    // The next full minute: a test never crosses one by accident, and sign-ins, which use the real time, stay fresh.
    public DateTimeOffset Now { get; set; } = new((DateTimeOffset.UtcNow.UtcTicks / Minute * Minute) + Minute, TimeSpan.Zero);

    public override DateTimeOffset GetUtcNow() => Now;
}

public sealed class LogText : ILoggerProvider, ILogger
{
    private readonly ConcurrentQueue<string> _lines = new();

    public string All => string.Join('\n', _lines);

    public ILogger CreateLogger(string categoryName) => this;

    public IDisposable? BeginScope<TState>(TState state)
        where TState : notnull => null;

    public bool IsEnabled(LogLevel logLevel) => true;

    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception, Func<TState, Exception?, string> formatter) =>
        _lines.Enqueue($"{formatter(state, exception)} {exception}");

    public void Dispose()
    {
    }
}
