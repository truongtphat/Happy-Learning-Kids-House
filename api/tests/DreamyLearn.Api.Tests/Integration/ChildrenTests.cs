using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Children;
using DreamyLearn.Api.Features.Sync;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ChildrenTests(PostgresApiFactory factory)
{
    private const int MaxChildrenPerParent = 6;
    private static readonly string[] _rightPictures = ["sun", "moon", "star"];
    private static readonly string[] _wrongPictures = ["cloud", "tree", "fish"];

    [Fact]
    public async Task CreatesUpToSixChildrenThenRejects()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        for (var index = 0; index < MaxChildrenPerParent; index++)
        {
            await ApiTestClient.CreateChildAsync(parent, $"Child {index}");
        }

        using var seventh = await parent.PostAsJsonAsync("/children", ApiTestClient.ChildBody("Seventh"), TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Conflict, seventh.StatusCode);
        Assert.Equal(["child_limit"], await ApiTestClient.ErrorCodesAsync(seventh));
    }

    [Fact]
    public async Task PinVerifyAcceptsTheRightPicturesAndRejectsWrongOnes()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var path = $"/children/{child.Id}";
        var cancellationToken = TestContext.Current.CancellationToken;

        using var verifyWithoutPin = await parent.PostAsJsonAsync($"{path}/pin/verify", new { pictures = _rightPictures }, cancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, verifyWithoutPin.StatusCode);

        using var setPin = await parent.PutAsJsonAsync($"{path}/pin", new { pictures = _rightPictures }, cancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, setPin.StatusCode);

        using var rightPin = await parent.PostAsJsonAsync($"{path}/pin/verify", new { pictures = _rightPictures }, cancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, rightPin.StatusCode);

        using var wrongPin = await parent.PostAsJsonAsync($"{path}/pin/verify", new { pictures = _wrongPictures }, cancellationToken);
        Assert.Equal(HttpStatusCode.Unauthorized, wrongPin.StatusCode);
        Assert.Equal(["invalid_pin"], await ApiTestClient.ErrorCodesAsync(wrongPin));
    }

    [Fact]
    public async Task DeletingAChildRemovesTheirProgress()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 2, DateTimeOffset.UtcNow.AddMinutes(-1)));

        using var delete = await parent.DeleteAsync($"/children/{child.Id}", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.NoContent, delete.StatusCode);

        var progressEvents = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ProgressEvents.CountAsync(progressEvent => progressEvent.ChildId == child.Id));
        var lessonProgress = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.LessonProgresses.CountAsync(progress => progress.ChildId == child.Id));
        Assert.Equal(0, progressEvents);
        Assert.Equal(0, lessonProgress);
    }

    [Fact]
    public async Task ATimeLimitReachesTheChildsOwnDevice()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        Assert.Equal(0, child.DailyLimitMinutes);
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);

        Assert.Equal(HttpStatusCode.NoContent, await SetTimeLimitAsync(parent, child.Id, 30));

        using var response = await device.PostAsJsonAsync("/device/sync", new { childId = child.Id, events = Array.Empty<object>() }, TestContext.Current.CancellationToken);
        Assert.Equal(30, (await ApiTestClient.ReadAsync<SyncResponse>(response)).Access.DailyLimitMinutes);
        Assert.Equal(30, (await ApiTestClient.SyncAsync(parent, child.Id, since: null)).Access.DailyLimitMinutes);

        // Editing the profile must not reset it.
        using var update = await parent.PutAsJsonAsync($"/children/{child.Id}", ApiTestClient.ChildBody("Mai"), TestContext.Current.CancellationToken);
        Assert.Equal(30, (await ApiTestClient.ReadAsync<ChildResponse>(update)).DailyLimitMinutes);
    }

    [Fact]
    public async Task OnlyTheParentSetsAKnownTimeLimit()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var stranger = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        Assert.Equal(HttpStatusCode.NotFound, await SetTimeLimitAsync(stranger, child.Id, 30));
        Assert.Equal(HttpStatusCode.BadRequest, await SetTimeLimitAsync(parent, child.Id, 25));
        Assert.Equal(HttpStatusCode.BadRequest, await SetTimeLimitAsync(parent, child.Id, null));
    }

    private static async Task<HttpStatusCode> SetTimeLimitAsync(HttpClient client, Guid childId, int? minutes)
    {
        using var response = await client.PutAsJsonAsync($"/children/{childId}/time-limit", new { minutes }, TestContext.Current.CancellationToken);
        return response.StatusCode;
    }
}
