using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Children;
using DreamyLearn.Api.Features.Sync;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class SyncTests(PostgresApiFactory factory)
{
    // Fixed past instant: stays clear of the server's clock and the future-skew clamp.
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public async Task SendingTheSameBatchTwiceStoresOnceAndKeepsAttempts()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var completion = ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _baseTime);

        await ApiTestClient.SyncAsync(parent, child.Id, since: null, completion);
        var second = await ApiTestClient.SyncAsync(parent, child.Id, since: null, completion);

        var storedEvents = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ProgressEvents.CountAsync(progressEvent => progressEvent.ChildId == child.Id));
        var progress = Assert.Single(second.LessonProgress);
        Assert.Equal(1, storedEvents);
        Assert.Equal(1, progress.Attempts);
    }

    [Fact]
    public async Task MergeKeepsBestStarsAndEarliestCompletion()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await ApiTestClient.SyncAsync(parent, child.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 2, _baseTime.AddMinutes(10)));
        await ApiTestClient.SyncAsync(parent, child.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _baseTime.AddMinutes(5)));
        var last = await ApiTestClient.SyncAsync(parent, child.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 1, _baseTime.AddMinutes(20)));

        var progress = Assert.Single(last.LessonProgress);
        Assert.Equal(3, progress.BestStars);
        Assert.Equal(_baseTime.AddMinutes(5), progress.CompletedAt);
        Assert.Equal(3, progress.Attempts);
    }

    [Fact]
    public async Task RejectsBadEventsWithoutFailingTheBatch()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var badEventId = Guid.NewGuid();
        var validEventId = Guid.NewGuid();

        var response = await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.InvalidTypeEvent(ApiTestClient.PublishedLessonSlug, _baseTime, badEventId),
            ApiTestClient.StartedEvent(ApiTestClient.PublishedLessonSlug, _baseTime, validEventId));

        var rejected = Assert.Single(response.Rejected);
        Assert.Equal(badEventId, rejected.Id);
        Assert.Equal("invalid_type", rejected.Reason);

        var storedIds = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ProgressEvents.Where(progressEvent => progressEvent.ChildId == child.Id).Select(progressEvent => progressEvent.Id).ToListAsync());
        Assert.Equal([validEventId], storedIds);
    }

    [Fact]
    public async Task CursorReturnsOnlyNewerProgress()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        var first = await ApiTestClient.SyncAsync(parent, child.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 2, _baseTime.AddMinutes(1)));

        // The cursor is inclusive: the row that produced it comes back again.
        var inclusive = await ApiTestClient.SyncAsync(parent, child.Id, first.Cursor);
        Assert.Equal([ApiTestClient.PublishedLessonSlug], inclusive.LessonProgress.Select(progress => progress.LessonId));

        var second = await ApiTestClient.SyncAsync(parent, child.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.SecondPublishedLessonSlug, 1, _baseTime.AddMinutes(2)));

        var newerOnly = await ApiTestClient.SyncAsync(parent, child.Id, second.Cursor);
        Assert.Equal([ApiTestClient.SecondPublishedLessonSlug], newerOnly.LessonProgress.Select(progress => progress.LessonId));
    }

    [Fact]
    public async Task EventIdOwnedByAnotherChildIsRejectedWithoutLeaking()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var firstChild = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var secondChild = await ApiTestClient.CreateChildAsync(parent, "Leo");
        var sharedEventId = Guid.NewGuid();

        await ApiTestClient.SyncAsync(parent, firstChild.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, _baseTime, sharedEventId));
        var conflict = await ApiTestClient.SyncAsync(parent, secondChild.Id, since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 1, _baseTime, sharedEventId));

        var rejected = Assert.Single(conflict.Rejected);
        Assert.Equal(sharedEventId, rejected.Id);
        Assert.Equal("id_conflict", rejected.Reason);

        var firstChildProgress = Assert.Single((await ApiTestClient.SyncAsync(parent, firstChild.Id, since: null)).LessonProgress);
        Assert.Equal(3, firstChildProgress.BestStars);
        Assert.Equal(1, firstChildProgress.Attempts);
    }
}
