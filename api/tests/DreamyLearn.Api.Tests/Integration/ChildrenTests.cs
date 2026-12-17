using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Children;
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
}
