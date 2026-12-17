using System.Net;
using DreamyLearn.Api.Features.Catalog;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class CatalogTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task ShowsOnlyPublishedLessonsAndNoAuthIsNeeded()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await client.GetAsync("/catalog", TestContext.Current.CancellationToken);
        var catalog = await ApiTestClient.ReadAsync<CatalogResponse>(response);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("public, max-age=300", response.Headers.GetValues("Cache-Control").Single());

        var island = Assert.Single(catalog.Islands, island => island.Id == ApiTestClient.IslandSlug);
        var lessonIds = island.Levels.SelectMany(level => level.Lessons).Select(lesson => lesson.LessonId).ToList();
        Assert.Contains(ApiTestClient.PublishedLessonSlug, lessonIds);
        Assert.Contains(ApiTestClient.SecondPublishedLessonSlug, lessonIds);
        Assert.DoesNotContain(ApiTestClient.UnpublishedLessonSlug, lessonIds);
    }
}
