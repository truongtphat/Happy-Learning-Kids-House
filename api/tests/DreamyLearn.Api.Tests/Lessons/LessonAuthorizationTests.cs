using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;

namespace DreamyLearn.Api.Tests.Lessons;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonAuthorizationTests(PostgresApiFactory factory)
{
    private static readonly HttpStatusCode[] _refusedStatuses = [HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden];

    [Fact]
    public async Task AnonymousCallsAreUnauthorized()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await client.GetAsync("/staff/lessons", TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ParentTokenCannotReachStaffLessons()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parent.GetAsync("/staff/lessons", TestContext.Current.CancellationToken);

        Assert.Contains(response.StatusCode, _refusedStatuses);
    }

    [Fact]
    public async Task ReviewerCannotCreateOrEditVersions()
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);
        using var reviewerClient = await StaffTestAccounts.SignInAsync(factory, reviewer);
        var versionsPath = $"/staff/lessons/{lessonId}/versions";
        var cancellationToken = TestContext.Current.CancellationToken;
        await CreateDraftAsync(authorClient, versionsPath);

        using var create = await reviewerClient.PostAsync(versionsPath, null, cancellationToken);
        using var edit = await reviewerClient.PutAsJsonAsync($"{versionsPath}/1", new { content = new { title = "Edited" } }, cancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, create.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, edit.StatusCode);
    }

    [Fact]
    public async Task AuthorCannotPublish()
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);
        var versionsPath = $"/staff/lessons/{lessonId}/versions";
        var cancellationToken = TestContext.Current.CancellationToken;
        await CreateDraftAsync(authorClient, versionsPath);
        using (var submitted = await authorClient.PostAsJsonAsync($"{versionsPath}/1/transition", new { to = "in_review", note = (string?)null }, cancellationToken))
        {
            Assert.Equal(HttpStatusCode.OK, submitted.StatusCode);
        }

        using var publish = await authorClient.PostAsJsonAsync($"{versionsPath}/1/transition", new { to = "published", note = (string?)null }, cancellationToken);

        Assert.Equal(HttpStatusCode.Conflict, publish.StatusCode);
        Assert.Contains("invalid_transition", await ApiTestClient.ErrorCodesAsync(publish));
    }

    [Fact]
    public async Task AuthorCannotEditAnotherAuthorsDraft()
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var owner = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        var otherAuthor = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var ownerClient = await StaffTestAccounts.SignInAsync(factory, owner);
        using var otherClient = await StaffTestAccounts.SignInAsync(factory, otherAuthor);
        var versionsPath = $"/staff/lessons/{lessonId}/versions";
        await CreateDraftAsync(ownerClient, versionsPath);

        using var edit = await otherClient.PutAsJsonAsync($"{versionsPath}/1", new { content = new { title = "Mine now" } }, TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, edit.StatusCode);
        Assert.Contains("not_version_author", await ApiTestClient.ErrorCodesAsync(edit));
    }

    private static async Task CreateDraftAsync(HttpClient client, string versionsPath)
    {
        using var created = await client.PostAsync(versionsPath, null, TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
    }
}
