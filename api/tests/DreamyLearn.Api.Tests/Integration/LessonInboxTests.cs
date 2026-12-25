using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonInboxTests(PostgresApiFactory factory)
{
    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task StaffSeeWhatWaitsAndContributorsAllOfTheirOwn()
    {
        var (first, _) = await SeedByContributorAsync(LessonVersionStatus.InReview);
        var (second, other) = await SeedByContributorAsync(LessonVersionStatus.Draft);
        using var reviewer = await SignInAsync(StaffRole.Reviewer);
        using var contributor = await StaffTestAccounts.SignInAsync(factory, other);

        var waiting = await ListAsync(reviewer);
        var own = Assert.Single(await ListAsync(contributor));

        Assert.All(waiting, item => Assert.Equal("in_review", item.Status));
        Assert.Contains(waiting, item => item.LessonId == first && item.MadeWith == "Claude Code" && item.MadeBy is not null);
        Assert.Equal((second, "draft"), (own.LessonId, own.Status));
    }

    [Fact]
    public async Task ContributorsReadOnlyTheirOwnAndWhatChildrenHave()
    {
        var (own, account) = await SeedByContributorAsync(LessonVersionStatus.Draft);
        var (hidden, _) = await SeedByContributorAsync(LessonVersionStatus.InReview);
        var (published, _) = await SeedByContributorAsync(LessonVersionStatus.Published);
        using var contributor = await StaffTestAccounts.SignInAsync(factory, account);

        Assert.Equal(HttpStatusCode.OK, await StatusAsync(contributor, $"/staff/lessons/{own}/versions/1"));
        Assert.Equal(HttpStatusCode.OK, await StatusAsync(contributor, $"/staff/lessons/{published}/versions/1"));
        Assert.Equal(HttpStatusCode.NotFound, await StatusAsync(contributor, $"/staff/lessons/{hidden}/versions/1"));
        Assert.Equal(HttpStatusCode.Forbidden, await StatusAsync(contributor, $"/staff/lessons/{own}"));
    }

    [Fact]
    public async Task AWaitingPictureIsNamedForItsLessonAndHiddenFromOthers()
    {
        var file = $"{Guid.NewGuid()}.webp";
        var (lesson, maker) = await SeedByContributorAsync(LessonVersionStatus.InReview, $$"""{"activities":[{"id":"a","image":"{{file}}"}]}""");
        var mediaId = await AddPictureAsync(file, maker.Id);
        var (foreign, _) = await SeedByContributorAsync(LessonVersionStatus.InReview, $$"""{"activities":[{"id":"a","image":"{{file}}"}]}""");
        using var admin = await SignInAsync(StaffRole.Admin);
        var stranger = await StaffTestAccounts.SeedAsync(factory, StaffRole.Contributor, AccessState.Approved);
        using var other = await StaffTestAccounts.SignInAsync(factory, stranger);

        var version = await admin.GetFromJsonAsync<LessonVersionResponse>($"/staff/lessons/{lesson}/versions/1", Token);
        var someoneElses = await admin.GetFromJsonAsync<LessonVersionResponse>($"/staff/lessons/{foreign}/versions/1", Token);

        Assert.Equal(new ContentPicture(file, mediaId, Source: null, DrawnWith: null), Assert.Single(version!.Pictures));
        Assert.Empty(someoneElses!.Pictures);
        Assert.Equal(HttpStatusCode.NotFound, await StatusAsync(other, $"/staff/media/{mediaId}/content"));
    }

    [Fact]
    public async Task SendingToReviewKeepsTheTime()
    {
        using var author = await SignInAsync(StaffRole.Author);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.StartVersionAsync(author, lessonId);
        await LessonTestClient.SaveAsync(author, lessonId, await LessonTestClient.ReadyContentAsync(factory, lessonId));
        using var sent = await LessonTestClient.MoveAsync(author, lessonId, "in_review");
        using var admin = await SignInAsync(StaffRole.Admin);

        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
        Assert.NotNull(Assert.Single(await ListAsync(admin), item => item.LessonId == lessonId).SentAt);
    }

    private static async Task<IReadOnlyList<LessonInboxItem>> ListAsync(HttpClient client) =>
        (await client.GetFromJsonAsync<List<LessonInboxItem>>("/staff/inbox/lessons", Token))!;

    private static async Task<HttpStatusCode> StatusAsync(HttpClient client, string address)
    {
        using var response = await client.GetAsync(address, Token);
        return response.StatusCode;
    }

    private async Task<HttpClient> SignInAsync(StaffRole role) =>
        await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, role));

    private async Task<(Guid LessonId, StaffAccount Maker)> SeedByContributorAsync(LessonVersionStatus status, string content = "{}")
    {
        var maker = await StaffTestAccounts.SeedAsync(factory, StaffRole.Contributor, AccessState.Approved);
        var lessonId = (await PackTestData.SeedVersionAsync(factory, content)).Lesson.Id;
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.LessonVersions
            .Where(version => version.LessonId == lessonId)
            .ExecuteUpdateAsync(set => set
                .SetProperty(version => version.Status, status)
                .SetProperty(version => version.AuthorId, maker.Id)
                .SetProperty(version => version.MadeWith, "Claude Code"), Token));
        return (lessonId, maker);
    }

    private Task<Guid> AddPictureAsync(string file, Guid ownerId) => ApiTestClient.QueryDatabaseAsync(factory, async db =>
    {
        var picture = new MediaAsset { Id = Guid.NewGuid(), R2Key = $"media/image/{file}", Kind = MediaKind.Image, Bytes = 1, OwnerId = ownerId, UploadedAt = DateTimeOffset.UtcNow };
        db.MediaAssets.Add(picture);
        await db.SaveChangesAsync(Token);
        return picture.Id;
    });
}
