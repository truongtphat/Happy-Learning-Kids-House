using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;

namespace DreamyLearn.Api.Tests.Lessons;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonFlowTests(PostgresApiFactory factory)
{
    [Fact]
    public async Task DraftIsEditedSubmittedAndPublished()
    {
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var authorClient = await StaffTestAccounts.SignInAsync(factory, author);
        using var reviewerClient = await StaffTestAccounts.SignInAsync(factory, reviewer);
        var versionsPath = $"/staff/lessons/{lessonId}/versions";
        var cancellationToken = TestContext.Current.CancellationToken;

        using var created = await authorClient.PostAsync(versionsPath, null, cancellationToken);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        using var edited = await authorClient.PutAsJsonAsync($"{versionsPath}/1", new { content = new { title = "Counting" } }, cancellationToken);
        Assert.Equal(HttpStatusCode.OK, edited.StatusCode);
        var editedVersion = await ApiTestClient.ReadAsync<LessonVersionResponse>(edited);

        using var submitted = await authorClient.PostAsJsonAsync($"{versionsPath}/1/transition", new { to = "in_review", note = (string?)null }, cancellationToken);
        Assert.Equal(HttpStatusCode.OK, submitted.StatusCode);

        using var published = await reviewerClient.PostAsJsonAsync($"{versionsPath}/1/transition", new { to = "published", note = "Looks good." }, cancellationToken);
        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
        Assert.Equal(1, await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));

        using var editPublished = await authorClient.PutAsJsonAsync($"{versionsPath}/1", new { content = new { title = "Changed" } }, cancellationToken);
        Assert.Equal(HttpStatusCode.Conflict, editPublished.StatusCode);
        Assert.Contains("not_draft", await ApiTestClient.ErrorCodesAsync(editPublished));

        using var secondDraft = await authorClient.PostAsync(versionsPath, null, cancellationToken);
        Assert.Equal(HttpStatusCode.Created, secondDraft.StatusCode);
        var copied = await ApiTestClient.ReadAsync<LessonVersionResponse>(secondDraft);
        Assert.Equal(2, copied.Version);
        Assert.Equal(editedVersion.Content.GetRawText(), copied.Content.GetRawText());
    }
}
