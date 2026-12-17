using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.Children;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AuthorizationTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task EveryDataEndpointRequiresLogin()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);
        var childId = Guid.NewGuid();

        using var listChildren = await client.GetAsync("/children", TestContext.Current.CancellationToken);
        using var createChild = await client.PostAsJsonAsync("/children", ApiTestClient.ChildBody("Mia"), TestContext.Current.CancellationToken);
        using var sync = await client.PostAsJsonAsync("/sync", new { childId, events = Array.Empty<object>() }, TestContext.Current.CancellationToken);
        using var catalog = await client.GetAsync("/catalog", TestContext.Current.CancellationToken);
        using var health = await client.GetAsync("/health", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, listChildren.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, createChild.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, sync.StatusCode);
        Assert.Equal(HttpStatusCode.OK, catalog.StatusCode);
        Assert.Equal(HttpStatusCode.OK, health.StatusCode);
    }

    [Fact]
    public async Task AParentCannotListAnotherFamilysChildren()
    {
        using var parentA = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var childOfA = await ApiTestClient.CreateChildAsync(parentA, "Mia");
        using var parentB = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parentB.GetAsync("/children", TestContext.Current.CancellationToken);
        var children = await ApiTestClient.ReadAsync<List<ChildResponse>>(response);

        Assert.DoesNotContain(children, child => child.Id == childOfA.Id);
    }

    [Fact]
    public async Task AParentCannotUpdateDeleteOrPinAnotherFamilysChild()
    {
        using var parentA = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var childOfA = await ApiTestClient.CreateChildAsync(parentA, "Mia");
        using var parentB = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var path = $"/children/{childOfA.Id}";
        var pictures = new { pictures = new[] { "sun", "moon", "star" } };
        var cancellationToken = TestContext.Current.CancellationToken;

        using var update = await parentB.PutAsJsonAsync(path, ApiTestClient.ChildBody("Hacked"), cancellationToken);
        using var delete = await parentB.DeleteAsync(path, cancellationToken);
        using var setPin = await parentB.PutAsJsonAsync($"{path}/pin", pictures, cancellationToken);
        using var clearPin = await parentB.DeleteAsync($"{path}/pin", cancellationToken);
        using var verifyPin = await parentB.PostAsJsonAsync($"{path}/pin/verify", pictures, cancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, update.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, delete.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, setPin.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, clearPin.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, verifyPin.StatusCode);

        using var listOfA = await parentA.GetAsync("/children", cancellationToken);
        var childrenOfA = await ApiTestClient.ReadAsync<List<ChildResponse>>(listOfA);
        var unchanged = Assert.Single(childrenOfA, child => child.Id == childOfA.Id);
        Assert.Equal("Mia", unchanged.Nickname);
        Assert.False(unchanged.HasPin);
    }

    [Fact]
    public async Task AParentCannotSyncAnotherFamilysChild()
    {
        using var parentA = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var childOfA = await ApiTestClient.CreateChildAsync(parentA, "Mia");
        using var parentB = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parentB.PostAsJsonAsync(
            "/sync",
            new
            {
                childId = childOfA.Id,
                events = new[] { ApiTestClient.CompletedEvent(ApiTestClient.PublishedLessonSlug, 3, DateTimeOffset.UtcNow.AddMinutes(-1)) },
            },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        var storedEvents = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.ProgressEvents.CountAsync(progressEvent => progressEvent.ChildId == childOfA.Id));
        Assert.Equal(0, storedEvents);
    }
}
