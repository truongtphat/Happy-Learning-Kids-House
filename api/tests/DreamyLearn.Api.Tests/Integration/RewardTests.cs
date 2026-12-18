using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class RewardTests(PostgresApiFactory factory)
{
    // Fixed past instant: stays clear of the server's clock and the future-skew clamp.
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);
    private static readonly Guid _firstLessonRewardId = new("6d1f8a10-0001-4a2b-9c3d-000000000001");

    [Fact]
    public async Task CompletingALessonGrantsFirstLesson()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        var response = await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 1, _baseTime));

        Assert.Contains(response.Rewards, reward => reward.RewardSlug == "first-lesson");
    }

    [Fact]
    public async Task SecondSyncDoesNotDuplicate()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var completion = ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 1, _baseTime);

        await ApiTestClient.SyncAsync(parent, child.Id, since: null, completion);
        await ApiTestClient.SyncAsync(parent, child.Id, since: null, completion);

        var stored = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ChildRewards.CountAsync(earned => earned.ChildId == child.Id && earned.RewardId == _firstLessonRewardId));
        Assert.Equal(1, stored);
    }

    [Fact]
    public async Task RewardsAreNotRevoked()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");

        await ApiTestClient.SyncAsync(
            parent,
            child.Id,
            since: null,
            ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 1, _baseTime));
        await ApiTestClient.SyncAsync(parent, child.Id, since: null);

        var stored = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ChildRewards.CountAsync(earned => earned.ChildId == child.Id && earned.RewardId == _firstLessonRewardId));
        Assert.Equal(1, stored);
    }
}
