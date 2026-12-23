using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Account;
using DreamyLearn.Api.Features.Paths;
using DreamyLearn.Api.Features.Summary;
using DreamyLearn.Api.Features.Sync;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class PathTests(PostgresApiFactory factory)
{
    private const string First = ApiTestClient.PublishedLessonSlug;
    private const string Second = ApiTestClient.SecondPublishedLessonSlug;
    private static readonly DateTimeOffset _baseTime = new(2026, 1, 1, 9, 0, 0, TimeSpan.Zero);

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task CreatesReordersAndDeletes()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        var created = await CreatePathAsync(parent, "  Cuối tuần  ", First, Second);
        using var updated = await parent.PutAsJsonAsync($"/paths/{created.Id}", new PathRequest("Weekend", [Second, First]), Token);
        var listed = Assert.Single(await ListPathsAsync(parent));

        Assert.Equal("Cuối tuần", created.Title);
        Assert.Equal([First, Second], created.LessonIds);
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);
        Assert.Equal("Weekend", listed.Title);
        Assert.Equal([Second, First], listed.LessonIds);

        using var deleted = await parent.DeleteAsync($"/paths/{created.Id}", Token);
        using var deletedAgain = await parent.DeleteAsync($"/paths/{created.Id}", Token);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, deletedAgain.StatusCode);
        Assert.Empty(await ListPathsAsync(parent));
    }

    [Fact]
    public async Task ShowsTheNewestPathFirst()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        await CreatePathAsync(parent, "Old", First);
        await CreatePathAsync(parent, "New", First);

        Assert.Equal(["New", "Old"], (await ListPathsAsync(parent)).Select(path => path.Title));
    }

    [Theory]
    [InlineData("no-such-lesson")]
    [InlineData(ApiTestClient.UnpublishedLessonSlug)]
    public async Task RefusesLessonsThatCannotBePlayed(string lessonId)
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parent.PostAsJsonAsync("/paths", new PathRequest("Path", [First, lessonId]), Token);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(["invalid_path_lessons"], await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task RefusesABadTitleAlsoWhenEditing()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var path = await CreatePathAsync(parent, "Path", First);

        using var response = await parent.PutAsJsonAsync($"/paths/{path.Id}", new PathRequest("http://x", [First]), Token);

        Assert.Equal(["invalid_path_title"], await ApiTestClient.ErrorCodesAsync(response));
        Assert.Equal("Path", Assert.Single(await ListPathsAsync(parent)).Title);
    }

    [Fact]
    public async Task ThePathAfterTheTwentiethIsRefused()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        for (var number = 1; number <= 20; number++)
        {
            await CreatePathAsync(parent, $"Path {number}", First);
        }

        using var response = await parent.PostAsJsonAsync("/paths", new PathRequest("Path 21", [First]), Token);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(["path_limit"], await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task AChildHasOnePathAndAPathCanHaveManyChildren()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var mia = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var leo = await ApiTestClient.CreateChildAsync(parent, "Leo");
        var letters = await CreatePathAsync(parent, "Letters", First);
        var numbers = await CreatePathAsync(parent, "Numbers", Second);

        await GiveAsync(parent, mia.Id, letters.Id);
        await GiveAsync(parent, mia.Id, numbers.Id);
        await GiveAsync(parent, leo.Id, numbers.Id);

        var paths = await ListPathsAsync(parent);
        Assert.Empty(paths.Single(path => path.Id == letters.Id).ChildIds);
        Assert.Equal([mia.Id, leo.Id], paths.Single(path => path.Id == numbers.Id).ChildIds);
    }

    [Fact]
    public async Task ThePathReachesTheChildWithSyncUntilItIsTakenAway()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        var path = await CreatePathAsync(parent, "Letters", Second, First);

        Assert.Null((await ApiTestClient.SyncAsync(parent, child.Id, since: null)).Path);
        await GiveAsync(parent, child.Id, path.Id);
        var onParentDevice = (await ApiTestClient.SyncAsync(parent, child.Id, since: null)).Path;
        var onChildDevice = (await SyncDeviceAsync(device, child.Id)).Path;
        await GiveAsync(parent, child.Id, null);

        Assert.NotNull(onParentDevice);
        Assert.Equal((path.Id, "Letters"), (onParentDevice.Id, onParentDevice.Title));
        Assert.Equal([Second, First], onParentDevice.LessonIds);
        Assert.Equal([Second, First], onChildDevice?.LessonIds);
        Assert.Null((await SyncDeviceAsync(device, child.Id)).Path);
    }

    [Fact]
    public async Task LessonsTakenOfflineAreLeftOutAndAnEmptyPathIsNone()
    {
        var slug = await SeedPublishedLessonAsync();
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var path = await CreatePathAsync(parent, "Letters", slug, First);
        await GiveAsync(parent, child.Id, path.Id);

        await UnpublishAsync(slug);
        var shorter = (await ApiTestClient.SyncAsync(parent, child.Id, since: null)).Path;
        await parent.PutAsJsonAsync($"/paths/{path.Id}", new PathRequest("Letters", [First]), Token);
        var stillListed = Assert.Single(await ListPathsAsync(parent)).LessonIds;

        Assert.Equal([First], shorter?.LessonIds);
        Assert.Equal([First], stillListed);

        var onlyOffline = await SeedPublishedLessonAsync();
        var emptyPath = await CreatePathAsync(parent, "Gone", onlyOffline);
        await GiveAsync(parent, child.Id, emptyPath.Id);
        await UnpublishAsync(onlyOffline);
        Assert.Null((await ApiTestClient.SyncAsync(parent, child.Id, since: null)).Path);
        Assert.Null((await GetSummaryAsync(parent, child.Id)).Path);
        // The adult still sees what is in it, to take it out.
        Assert.Equal([onlyOffline], (await ListPathsAsync(parent)).Single(listed => listed.Id == emptyPath.Id).LessonIds);
    }

    [Fact]
    public async Task TheSummaryShowsProgressAndDeletingThePathKeepsTheStars()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var path = await CreatePathAsync(parent, "Letters", First, Second);
        await GiveAsync(parent, child.Id, path.Id);
        await ApiTestClient.SyncAsync(parent, child.Id, since: null, ApiTestClient.CompletedEvent(First, 3, _baseTime));

        Assert.Equal(new PathProgressDto("Letters", 1, 2), (await GetSummaryAsync(parent, child.Id)).Path);

        using var deleted = await parent.DeleteAsync($"/paths/{path.Id}", Token);
        var summary = await GetSummaryAsync(parent, child.Id);
        Assert.Null(summary.Path);
        Assert.Equal(3, summary.Totals.Stars);
    }

    [Fact]
    public async Task AnotherParentCannotSeeChangeOrGive()
    {
        using var owner = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var ownersChild = await ApiTestClient.CreateChildAsync(owner, "Mia");
        var ownersPath = await CreatePathAsync(owner, "Letters", First);
        using var stranger = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var strangersChild = await ApiTestClient.CreateChildAsync(stranger, "Leo");
        var strangersPath = await CreatePathAsync(stranger, "Mine", First);

        using var edit = await stranger.PutAsJsonAsync($"/paths/{ownersPath.Id}", new PathRequest("Hacked", [Second]), Token);
        using var delete = await stranger.DeleteAsync($"/paths/{ownersPath.Id}", Token);
        using var giveToTheirChild = await PutPathAsync(stranger, ownersChild.Id, strangersPath.Id);
        using var takeFromTheirChild = await PutPathAsync(stranger, ownersChild.Id, null);
        using var giveTheirPath = await PutPathAsync(stranger, strangersChild.Id, ownersPath.Id);

        Assert.All([edit, delete, giveToTheirChild, takeFromTheirChild, giveTheirPath], response => Assert.Equal(HttpStatusCode.NotFound, response.StatusCode));
        Assert.Equal(["Mine"], (await ListPathsAsync(stranger)).Select(path => path.Title));
        Assert.Equal("Letters", Assert.Single(await ListPathsAsync(owner)).Title);
    }

    [Fact]
    public async Task OnlyASignedInParentReachesPaths()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        using var device = await ApiTestClient.LinkDeviceAsync(factory, parent, child.Id);
        using var staff = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));

        foreach (var (client, expected) in new[] { (device, HttpStatusCode.Unauthorized), (staff, HttpStatusCode.Forbidden) })
        {
            var id = Guid.NewGuid();
            using var list = await client.GetAsync("/paths", Token);
            using var create = await client.PostAsJsonAsync("/paths", new PathRequest("Path", [First]), Token);
            using var edit = await client.PutAsJsonAsync($"/paths/{id}", new PathRequest("Path", [First]), Token);
            using var delete = await client.DeleteAsync($"/paths/{id}", Token);
            using var give = await PutPathAsync(client, child.Id, null);

            Assert.All([list, create, edit, delete, give], response => Assert.Equal(expected, response.StatusCode));
        }
    }

    [Fact]
    public async Task PathsAreInTheDownloadAndGoWithTheAccount()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());
        var child = await ApiTestClient.CreateChildAsync(parent, "Mia");
        var path = await CreatePathAsync(parent, "Letters", First, Second);
        await GiveAsync(parent, child.Id, path.Id);

        using var download = await parent.GetAsync("/account/export", Token);
        var exported = Assert.Single((await ApiTestClient.ReadAsync<AccountExport>(download)).Paths);
        using var deletion = await parent.SendAsync(
            new HttpRequestMessage(HttpMethod.Delete, "/account") { Content = JsonContent.Create(new { password = ApiTestClient.Password }) },
            Token);

        Assert.Equal("Letters", exported.Title);
        Assert.Equal([First, Second], exported.LessonIds);
        Assert.Equal(child.Id, Assert.Single(exported.GivenTo).ChildId);
        Assert.Equal(HttpStatusCode.NoContent, deletion.StatusCode);
        Assert.Equal(0, await ApiTestClient.QueryDatabaseAsync(factory, async db =>
            await db.LearningPaths.CountAsync(row => row.Id == path.Id)
            + await db.LearningPathItems.CountAsync(row => row.PathId == path.Id)
            + await db.LearningPathChildren.CountAsync(row => row.PathId == path.Id)));
    }

    private static async Task<PathResponse> CreatePathAsync(HttpClient parent, string title, params string[] lessonIds)
    {
        using var response = await parent.PostAsJsonAsync("/paths", new PathRequest(title, lessonIds), Token);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await ApiTestClient.ReadAsync<PathResponse>(response);
    }

    private static async Task<List<PathResponse>> ListPathsAsync(HttpClient parent)
    {
        using var response = await parent.GetAsync("/paths", Token);
        return await ApiTestClient.ReadAsync<List<PathResponse>>(response);
    }

    private static Task<HttpResponseMessage> PutPathAsync(HttpClient client, Guid childId, Guid? pathId) =>
        client.PutAsJsonAsync($"/children/{childId}/path", new GivePathRequest(pathId), Token);

    private static async Task GiveAsync(HttpClient parent, Guid childId, Guid? pathId)
    {
        using var response = await PutPathAsync(parent, childId, pathId);
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
    }

    private static async Task<SyncResponse> SyncDeviceAsync(HttpClient device, Guid childId)
    {
        using var response = await device.PostAsJsonAsync("/device/sync", new { childId }, Token);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ApiTestClient.ReadAsync<SyncResponse>(response);
    }

    private static async Task<SummaryResponse> GetSummaryAsync(HttpClient parent, Guid childId)
    {
        using var response = await parent.GetAsync($"/children/{childId}/summary", Token);
        return await ApiTestClient.ReadAsync<SummaryResponse>(response);
    }

    private async Task<string> SeedPublishedLessonAsync()
    {
        var slug = $"it-path-{Guid.NewGuid():N}";
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var levelId = await db.Lessons.Where(lesson => lesson.Slug == First).Select(lesson => lesson.LevelId).FirstAsync(Token);
        db.Lessons.Add(new Lesson { Id = Guid.NewGuid(), LevelId = levelId, Slug = slug, Sort = 99, TitleJson = "{\"en\":\"Path\",\"vi\":\"Path\"}", CurrentPublishedVersion = 1 });
        await db.SaveChangesAsync(Token);
        return slug;
    }

    private Task<int> UnpublishAsync(string slug) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.Lessons
            .Where(lesson => lesson.Slug == slug)
            .ExecuteUpdateAsync(setters => setters.SetProperty(lesson => lesson.CurrentPublishedVersion, (int?)null), Token));
}
