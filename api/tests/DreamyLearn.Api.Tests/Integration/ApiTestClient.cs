using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Access;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Children;
using DreamyLearn.Api.Features.Sync;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

public static class ApiTestClient
{
    public const string Password = "correct-horse-battery";
    public const string RefreshCookieName = "dl_refresh";
    public const string IslandSlug = "it-island";
    public const string PublishedLessonSlug = "it-counting-1";
    public const string SecondPublishedLessonSlug = "it-counting-2";
    public const string UnpublishedLessonSlug = "it-draft-lesson";

    private static readonly Uri _baseAddress = new("https://localhost");

    public static string NewEmail() => $"{Guid.NewGuid():N}@example.com";

    public static object RegisterBody(string email) =>
        new { email, password = Password, uiLocale = "en", consent = true, consentVersion = ConsentVersions.Current };

    public static object ChildBody(string nickname) => new
    {
        nickname,
        avatarId = "fox",
        birthYear = DateTimeOffset.UtcNow.Year - 7,
        uiLocale = "en",
        voiceEnId = (Guid?)null,
        voiceViId = (Guid?)null,
        autoVoice = false,
    };

    public static object CompletedEvent(string lessonSlug, int stars, DateTimeOffset occurredAt, Guid? id = null) => new
    {
        id = id ?? Guid.NewGuid(),
        lessonId = lessonSlug,
        lessonVersion = 1,
        type = "completed",
        payload = new { stars },
        occurredAt,
    };

    public static object StartedEvent(string lessonSlug, DateTimeOffset occurredAt, Guid? id = null) => new
    {
        id = id ?? Guid.NewGuid(),
        lessonId = lessonSlug,
        lessonVersion = 1,
        type = "started",
        occurredAt,
    };

    public static object AnsweredEvent(string lessonSlug, bool correct, int attempt, DateTimeOffset occurredAt, object? seconds = null, Guid? id = null) => new
    {
        id = id ?? Guid.NewGuid(),
        lessonId = lessonSlug,
        lessonVersion = 1,
        activityId = "a1",
        type = "answered",
        payload = seconds is null ? new { correct, attempt } : (object)new { correct, attempt, seconds },
        occurredAt,
    };

    public static object InvalidTypeEvent(string lessonSlug, DateTimeOffset occurredAt, Guid id) => new
    {
        id,
        lessonId = lessonSlug,
        lessonVersion = 1,
        type = "bogus",
        occurredAt,
    };

    public static HttpClient CreateAnonymousClient(WebApplicationFactory<Program> factory, bool handleCookies = true) =>
        factory.CreateClient(new WebApplicationFactoryClientOptions
        {
            BaseAddress = _baseAddress,
            HandleCookies = handleCookies,
        });

    // The returned client carries the access token; the refresh cookie lives in its cookie container.
    public static async Task<HttpClient> RegisterAsync(WebApplicationFactory<Program> factory, string email)
    {
        var client = CreateAnonymousClient(factory);
        using var response = await client.PostAsJsonAsync(
            "/auth/register",
            RegisterBody(email),
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        var session = await ReadAsync<AuthResponse>(response);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", session.AccessToken);
        return client;
    }

    public static async Task<ChildResponse> CreateChildAsync(HttpClient client, string nickname)
    {
        using var response = await client.PostAsJsonAsync("/children", ChildBody(nickname), TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        return await ReadAsync<ChildResponse>(response);
    }

    public static async Task<AccessPassResponse> OpenPassAsync(HttpClient parent, Guid childId, DateTimeOffset endsAt)
    {
        using var response = await parent.PutAsJsonAsync(
            $"/children/{childId}/pass",
            new { endsAt, password = Password },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        return await ReadAsync<AccessPassResponse>(response);
    }

    public static async Task<string> CreateLinkCodeAsync(HttpClient parent, Guid childId)
    {
        using var response = await parent.PostAsync($"/children/{childId}/link-codes", null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        return (await ReadAsync<LinkCodeResponse>(response)).Code;
    }

    // The returned client is the child's device: its cookie container holds the device cookie, and nobody is signed in.
    public static async Task<HttpClient> LinkDeviceAsync(WebApplicationFactory<Program> factory, HttpClient parent, Guid childId)
    {
        var code = await CreateLinkCodeAsync(parent, childId);
        var device = CreateAnonymousClient(factory);
        using var response = await device.PostAsJsonAsync(
            "/device/link",
            new { code, deviceKind = "tablet" },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);

        return device;
    }

    public static async Task<SyncResponse> SyncAsync(HttpClient client, Guid childId, string? since, params object[] events)
    {
        using var response = await client.PostAsJsonAsync(
            "/sync",
            new { childId, since, events },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        return await ReadAsync<SyncResponse>(response);
    }

    public static Task<HttpResponseMessage> PostWithRefreshCookieAsync(HttpClient client, string path, string refreshToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, path);
        request.Headers.Add("Cookie", $"{RefreshCookieName}={refreshToken}");
        return client.SendAsync(request, TestContext.Current.CancellationToken);
    }

    public static string? RefreshSetCookieHeader(HttpResponseMessage response)
    {
        if (!response.Headers.TryGetValues("Set-Cookie", out var cookies))
        {
            return null;
        }

        return cookies.FirstOrDefault(cookie => cookie.StartsWith($"{RefreshCookieName}=", StringComparison.Ordinal));
    }

    public static string RefreshTokenFrom(HttpResponseMessage response)
    {
        var header = RefreshSetCookieHeader(response)
            ?? throw new InvalidOperationException("The response did not set the refresh cookie.");
        return header.Split(';')[0][$"{RefreshCookieName}=".Length..];
    }

    public static async Task<string[]> ErrorCodesAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
        return document.RootElement.GetProperty("errors").EnumerateArray().Select(error => error.GetString()!).ToArray();
    }

    public static async Task<T> ReadAsync<T>(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<T>(TestContext.Current.CancellationToken))!;

    public static async Task<T> QueryDatabaseAsync<T>(
        WebApplicationFactory<Program> factory,
        Func<DreamyLearnDbContext, Task<T>> query)
    {
        using var scope = factory.Services.CreateScope();
        return await query(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>());
    }

    public static async Task SeedCatalogAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();

        var islandId = Guid.NewGuid();
        var levelId = Guid.NewGuid();
        db.Islands.Add(new Island
        {
            Id = islandId,
            Slug = IslandSlug,
            Sort = 1,
            Color = "#8FBFA8",
            NameJson = "{\"en\":\"Test island\",\"vi\":\"Dao thu\"}",
            Status = IslandStatus.Live,
        });
        db.Levels.Add(new Level
        {
            Id = levelId,
            IslandId = islandId,
            Sort = 1,
            TitleJson = "{\"en\":\"Level 1\",\"vi\":\"Cap 1\"}",
        });
        db.Lessons.AddRange(
            NewLesson(levelId, PublishedLessonSlug, sort: 1, published: true),
            NewLesson(levelId, SecondPublishedLessonSlug, sort: 2, published: true),
            NewLesson(levelId, UnpublishedLessonSlug, sort: 3, published: false));

        await db.SaveChangesAsync();
    }

    private static Lesson NewLesson(Guid levelId, string slug, int sort, bool published) => new()
    {
        Id = Guid.NewGuid(),
        LevelId = levelId,
        Slug = slug,
        Sort = sort,
        TitleJson = "{\"en\":\"Counting\",\"vi\":\"Dem\"}",
        CurrentPublishedVersion = published ? 1 : null,
    };
}
