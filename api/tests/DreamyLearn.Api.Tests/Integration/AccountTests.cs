using System.Net;
using System.Net.Http.Json;
using System.Globalization;
using DreamyLearn.Api.Features.Account;
using DreamyLearn.Api.Features.Auth;
using DreamyLearn.Api.Features.Children;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AccountTests(PostgresApiFactory factory)
{
    // Fixed past instant: stays clear of the server's clock and the future-skew clamp.
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task ExportRequiresLogin()
    {
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await anonymous.GetAsync("/account/export", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ExportOnlyOwnData()
    {
        using var owner = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var ownerChild = await ApiTestClient.CreateChildAsync(owner, "Mia");
        using var stranger = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        await ApiTestClient.CreateChildAsync(stranger, "Leo");

        using var response = await owner.GetAsync("/account/export", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var export = await ApiTestClient.ReadAsync<ExportResponse>(response);
        var child = Assert.Single(export.Children);
        Assert.Equal(ownerChild.Id, child.Id);
    }

    [Fact]
    public async Task ExportHasTheConsentSessionsAndEveryLearningEvent()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.StartedEvent(ApiTestClient.PublishedLessonSlug, _baseTime),
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _baseTime.AddMinutes(4)));

        using var response = await parent.GetAsync("/account/export", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var export = await ApiTestClient.ReadAsync<AccountExport>(response);
        Assert.Equal(ConsentVersions.Current, export.Account.ConsentVersion);
        Assert.Single(export.Sessions);
        var events = Assert.Single(export.Children).LearningEvents;
        Assert.Equal(["started", "completed"], events.Select(entry => entry.Type));
        Assert.Equal(3, events[1].Details.GetProperty("stars").GetInt32());
        var lesson = Assert.Single(Assert.Single(export.Children).LessonRecord);
        Assert.Equal((ApiTestClient.PublishedLessonSlug, 1, 3), (lesson.LessonId, lesson.Visits, lesson.BestStars));
    }

    [Fact]
    public async Task DeleteWithWrongPasswordKeepsAccount()
    {
        var email = ApiTestClient.NewEmail();
        using var parent = await ApiTestClient.RegisterAsync(factory, email);

        using var response = await parent.SendAsync(
            new HttpRequestMessage(HttpMethod.Delete, "/account")
            {
                Content = JsonContent.Create(new { password = "wrong-horse-battery" }),
            },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
        var stillThere = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ParentAccounts.AnyAsync(account => account.Email == email));
        Assert.True(stillThere);
    }

    [Fact]
    public async Task DeleteRemovesEverything()
    {
        var email = ApiTestClient.NewEmail();
        using var parent = await ApiTestClient.RegisterAsync(factory, email);
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _baseTime));
        var today = DateTimeOffset.UtcNow.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
        using var playDayResponse = await parent.PostAsJsonAsync(
            "/sync",
            new { childId = child.Id, since = (string?)null, events = Array.Empty<object>(), playTime = new { sourceId = Guid.NewGuid(), today, days = new[] { new { date = today, seconds = 300 } } } },
            TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, playDayResponse.StatusCode);

        await ApiTestClient.OpenPassAsync(parent, child.Id, DateTimeOffset.UtcNow.AddDays(30));
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);

        using var response = await parent.SendAsync(
            new HttpRequestMessage(HttpMethod.Delete, "/account")
            {
                Content = JsonContent.Create(new { password = ApiTestClient.Password }),
            },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        await AssertNothingLeftAsync(email, child.Id);

        using var staleToken = await parent.GetAsync("/children", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Unauthorized, staleToken.StatusCode);
    }

    [Fact]
    public async Task DeleteRequiresPassword()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parent.SendAsync(
            new HttpRequestMessage(HttpMethod.Delete, "/account")
            {
                Content = JsonContent.Create(new { password = (string?)null }),
            },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["missing_credentials"], await ApiTestClient.ErrorCodesAsync(response));
    }

    private async Task AssertNothingLeftAsync(string email, Guid childId)
    {
        var counts = await ApiTestClient.QueryDatabaseAsync(factory, async db => new
        {
            Parents = await db.ParentAccounts.CountAsync(account => account.Email == email),
            Children = await db.ChildProfiles.CountAsync(profile => profile.Id == childId),
            ProgressEvents = await db.ProgressEvents.CountAsync(progressEvent => progressEvent.ChildId == childId),
            LessonProgress = await db.LessonProgresses.CountAsync(progress => progress.ChildId == childId),
            LessonPractice = await db.LessonPractices.CountAsync(practice => practice.ChildId == childId),
            PlayDays = await db.ChildPlayDays.CountAsync(entry => entry.ChildId == childId),
            Rewards = await db.ChildRewards.CountAsync(earned => earned.ChildId == childId),
            Passes = await db.AccessPasses.CountAsync(pass => pass.ChildId == childId),
            Devices = await db.DeviceLinks.CountAsync(link => link.ChildId == childId),
        });

        Assert.Equal(0, counts.Parents);
        Assert.Equal(0, counts.Children);
        Assert.Equal(0, counts.ProgressEvents);
        Assert.Equal(0, counts.LessonProgress);
        Assert.Equal(0, counts.LessonPractice);
        Assert.Equal(0, counts.PlayDays);
        Assert.Equal(0, counts.Rewards);
        Assert.Equal(0, counts.Passes);
        Assert.Equal(0, counts.Devices);
    }

    private sealed record ExportResponse(DateTimeOffset ExportedAt, IReadOnlyList<ExportChild> Children);

    private sealed record ExportChild(Guid Id, string Nickname);
}
