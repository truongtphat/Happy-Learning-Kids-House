using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Features.Proposals.Kinds;
using DreamyLearn.Api.Features.Scenes;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.Proposals;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ProposalTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private const string Address = "/staff/proposals";
    private const string Tool = "Claude Code";
    private const int AtOnce = Attack.CallsAtOnce;

    private readonly TempMediaRoot _root = new();
    private WebApplicationFactory<Program> _host = null!;
    private HttpClient _admin = null!;
    private ProposalMaker _maker = null!;
    private HttpClient _contributor = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync()
    {
        await ArtCornerTables.EmptyAsync(factory.Services);
        _host = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", _root.Path));
        _admin = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));
        (_maker, _contributor) = await ContributorAsync();
    }

    public async ValueTask DisposeAsync()
    {
        _admin.Dispose();
        _contributor.Dispose();
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task ASceneBecomesADraftWithItsPicturesInTheLibrary()
    {
        var picture = await UploadAsync(_maker.StaffId);
        var id = await MakeAsync("scene", ProposalExamples.Scene(picture.Name));
        Assert.DoesNotContain(picture.Id, await LibraryAsync());
        var shown = await ReadAsync(_admin, id);
        Assert.Equal((Tool, picture.Id), (shown.Proposal.MadeWith, Assert.Single(shown.Pictures).MediaId));

        var accepted = await AcceptedAsync(id);

        Assert.Equal("accepted", accepted.Proposal.Status);
        using var response = await _admin.GetAsync($"/staff/scenes/{accepted.MadeId}", Token);
        var scene = await ApiTestClient.ReadAsync<SceneResponse>(response);
        Assert.Equal(("Quiet pond", picture.Name, null), (scene.Name.En, scene.Content.Background, scene.PublishedVersion));
        Assert.Contains(picture.Id, await LibraryAsync());
        AssertNothingIsPublished();
    }

    [Fact]
    public async Task AChangedSceneIsANewOneAndANewerOriginalIsAskedAbout()
    {
        using var scenes = await SceneClient.SignInAsync(factory, _host);
        var original = await scenes.CreatePublishedAsync();
        var content = ProposalExamples.Scene(original.Content.Background!);
        content["copyOf"] = original.Id;
        var id = await MakeAsync("scene", content);
        Assert.False((await ReadAsync(_admin, id)).HasNewerState);
        await scenes.PublishAsync(await scenes.SaveAsync(original, original.Content));

        using var asked = await AcceptAsync(id);
        Assert.Equal(["newer_state"], await ApiTestClient.ErrorCodesAsync(asked));
        Assert.True((await ReadAsync(_admin, id)).HasNewerState);
        using var confirmed = await AcceptAsync(id, evenIfNewer: true);

        var accepted = await ApiTestClient.ReadAsync<ProposalResponse>(confirmed);
        Assert.NotEqual(original.Id, accepted.MadeId);
        var made = await scenes.GetAsync(accepted.MadeId!.Value);
        Assert.Equal(("Quiet pond (proposal)", "Ao yên tĩnh (đề xuất)"), (made.Name.En, made.Name.Vi));
        Assert.Equal(original.Name, (await scenes.GetAsync(original.Id)).Name);
    }

    [Fact]
    public async Task AColoringPictureIsHiddenAndCrayonsWaitForPublishing()
    {
        var picture = await UploadAsync(_maker.StaffId);
        var pictureId = await MakeAsync("coloring-picture", ProposalExamples.ColoringPicture(picture.Name));
        var crayonsId = await MakeAsync("crayons", ProposalExamples.Crayons());

        var accepted = await AcceptedAsync(pictureId);
        await AcceptedAsync(crayonsId);

        using var response = await _admin.GetAsync("/staff/art-corner", Token);
        var corner = await ApiTestClient.ReadAsync<ArtCornerResponse>(response);
        var added = Assert.Single(corner.Pictures);
        Assert.Equal((accepted.MadeId, "Turtle", false), (added.Id, added.Name.En, added.Shown));
        Assert.Equal([12, 48], corner.Sizes);
        Assert.Null(corner.PublishedAt);
        AssertNothingIsPublished();
    }

    [Fact]
    public async Task CrayonsThatChangedSinceAreAskedAbout()
    {
        var first = await MakeAsync("crayons", ProposalExamples.Crayons());
        var second = await MakeAsync("crayons", ProposalExamples.Crayons());
        await AcceptedAsync(first);

        using var asked = await AcceptAsync(second);
        using var confirmed = await AcceptAsync(second, evenIfNewer: true);

        Assert.Equal(["newer_state"], await ApiTestClient.ErrorCodesAsync(asked));
        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
    }

    [Fact]
    public async Task ALevelIsAddedAndLevelsAreOrdered()
    {
        var island = await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            var added = new Island { Id = Guid.NewGuid(), Slug = $"proposed-{UniqueText.Letters()}", Sort = 70, Color = "#8FBFA8", NameJson = "{\"en\":\"I\",\"vi\":\"I\"}", Status = IslandStatus.Live };
            db.Add(added);
            await db.SaveChangesAsync(Token);
            return added;
        });
        var first = (await AcceptedAsync(await MakeAsync("level", ProposalExamples.Level(island.Slug)))).MadeId!.Value;
        var second = (await AcceptedAsync(await MakeAsync("level", ProposalExamples.Level(island.Slug)))).MadeId!.Value;
        var newOrder = new JsonObject { ["island"] = island.Slug, ["order"] = new JsonArray(second, first) };
        var stale = await MakeAsync("level", newOrder.DeepClone().AsObject(), basedOn: LevelProposal.MarkOf([second, first]));
        var order = await MakeAsync("level", newOrder, basedOn: LevelProposal.MarkOf([first, second]));

        using var asked = await AcceptAsync(stale);
        await AcceptedAsync(order);

        Assert.Equal(["newer_state"], await ApiTestClient.ErrorCodesAsync(asked));
        var levels = await ApiTestClient.QueryDatabaseAsync(factory, db =>
            db.Levels.Where(level => level.IslandId == island.Id).OrderBy(level => level.Sort).Select(level => level.Id).ToListAsync(Token));
        Assert.Equal([second, first], levels);

        // Someone adds a level: this order no longer fits, also when confirmed.
        var tooFew = await MakeAsync("level", new JsonObject { ["island"] = island.Slug, ["order"] = new JsonArray(first, second) });
        await AcceptedAsync(await MakeAsync("level", ProposalExamples.Level(island.Slug)));
        using var refused = await AcceptAsync(tooFew, evenIfNewer: true);
        var shown = await ReadAsync(_admin, tooFew);
        Assert.Equal(["proposal_not_ready"], await ApiTestClient.ErrorCodesAsync(refused));
        Assert.Equal("open", shown.Proposal.Status);
        Assert.Equal(("level_order_mismatch", "order"), shown.Problems.Select(problem => (problem.Code, problem.Path)).Single());
    }

    [Fact]
    public async Task AcceptingAtTheSameMomentMakesOneThing()
    {
        var picture = await UploadAsync(_maker.StaffId);
        var id = await MakeAsync("coloring-picture", ProposalExamples.ColoringPicture(picture.Name));
        var hash = (await ReadAsync(_admin, id)).ContentHash;

        var answers = await Attack.AtOnceAsync(() => _admin.PostAsJsonAsync($"{Address}/{id}/accept", new { contentHash = hash }, Token), AtOnce);

        Assert.Single(answers, HttpStatusCode.OK);
        Assert.Equal(AtOnce - 1, answers.Count(answer => answer == HttpStatusCode.Conflict));
        Assert.Equal(1, await ApiTestClient.QueryDatabaseAsync(factory, db => db.ColoringPages.CountAsync(page => page.MediaId == picture.Id, Token)));
        using var again = await AcceptAsync(id);
        using var declined = await _admin.PostAsJsonAsync($"{Address}/{id}/decline", new { note = "No" }, Token);
        Assert.Equal(["proposal_not_open"], await ApiTestClient.ErrorCodesAsync(again));
        Assert.Equal(["proposal_not_open"], await ApiTestClient.ErrorCodesAsync(declined));
    }

    [Fact]
    [Trait(Attack.Number, "D2")]
    public async Task AProposalThatChangedAfterItWasShownIsNotAccepted()
    {
        var id = await MakeAsync("idea", ProposalExamples.Idea());
        var shown = await ReadAsync(_admin, id);
        var changed = ProposalExamples.Idea();
        changed["title"] = "Something else";
        await UseAsync(async proposals => Assert.Null((await proposals.UpdateAsync(_maker, id, Element(changed), null, Token)).Error));

        using var refused = await AcceptAsync(id, hash: shown.ContentHash);
        using var withoutHash = await _admin.PostAsJsonAsync($"{Address}/{id}/accept", new { }, Token);

        Assert.Equal(["changed_since"], await ApiTestClient.ErrorCodesAsync(refused));
        Assert.Equal(["content_hash_needed"], await ApiTestClient.ErrorCodesAsync(withoutHash));
        Assert.Equal("Something else", (await AcceptedAsync(id)).Proposal.Title);
    }

    [Fact]
    public async Task DecliningNeedsANoteThatTheMakerReads()
    {
        var id = await MakeAsync("idea", ProposalExamples.Idea());

        using var withoutNote = await _admin.PostAsJsonAsync($"{Address}/{id}/decline", new { note = " " }, Token);
        using var declined = await _admin.PostAsJsonAsync($"{Address}/{id}/decline", new { note = "Too large for now." }, Token);

        Assert.Equal(["invalid_note"], await ApiTestClient.ErrorCodesAsync(withoutNote));
        Assert.Equal(HttpStatusCode.OK, declined.StatusCode);
        var seen = (await ReadAsync(_contributor, id)).Proposal;
        Assert.Equal(("declined", "Too large for now."), (seen.Status, seen.Note));
        await UseAsync(async proposals =>
        {
            Assert.Equal("proposal_not_open", (await proposals.UpdateAsync(_maker, id, Element(ProposalExamples.Idea()), null, Token)).Error);
            Assert.Equal("proposal_not_open", (await proposals.WithdrawAsync(_maker, id, Token)).Error);
        });
    }

    [Fact]
    [Trait(Attack.Number, "C2")]
    public async Task SomeoneElsesWorkAnswersLikeAnUnknownId()
    {
        var (other, otherClient) = await ContributorAsync();
        using var author = await StaffTestAccounts.SignInAsync(_host, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        var upload = await UploadAsync(_maker.StaffId);
        var id = await MakeAsync("idea", ProposalExamples.Idea());

        using (otherClient)
        {
            foreach (var client in new[] { otherClient, author })
            {
                using var foreign = await client.GetAsync($"{Address}/{id}", Token);
                using var unknown = await client.GetAsync($"{Address}/{Guid.NewGuid()}", Token);
                Assert.Equal(HttpStatusCode.NotFound, foreign.StatusCode);
                Assert.Equal(await ApiTestClient.ErrorCodesAsync(unknown), await ApiTestClient.ErrorCodesAsync(foreign));
                Assert.Empty((await client.GetFromJsonAsync<List<ProposalListItem>>(Address, Token))!);
            }
        }

        await UseAsync(async proposals =>
        {
            Assert.Equal("not_found", (await proposals.UpdateAsync(other, id, Element(ProposalExamples.Idea()), null, Token)).Error);
            Assert.Equal("not_found", (await proposals.WithdrawAsync(other, id, Token)).Error);
            // Someone else's upload looks like one that does not exist.
            foreach (var name in new[] { upload.Name, $"{Guid.NewGuid()}.webp" })
            {
                var refused = await proposals.CreateAsync(other, "coloring-picture", Element(ProposalExamples.ColoringPicture(name)), null, Token);
                Assert.Equal(("missing_media", "picture"), (Assert.Single(refused.Problems!).Code, refused.Problems![0].Path));
            }
        });
        Assert.Equal(id, Assert.Single((await _contributor.GetFromJsonAsync<List<ProposalListItem>>(Address, Token))!).Id);
    }

    [Fact]
    [Trait(Attack.Number, "C2")]
    public async Task ALessonCannotUseSomeoneElsesUpload()
    {
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(_host, author);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.StartVersionAsync(client, lessonId);
        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        var foreign = await UploadAsync(_maker.StaffId);
        var own = await UploadAsync(author.Id);

        content["activities"]![0]!["choices"]![0]!["image"] = foreign.Name;
        using var savedForeign = await LessonTestClient.SaveAsync(client, lessonId, content);
        using var refused = await LessonTestClient.MoveAsync(client, lessonId, "in_review");
        content["activities"]![0]!["choices"]![0]!["image"] = own.Name;
        using var savedOwn = await LessonTestClient.SaveAsync(client, lessonId, content);
        using var sent = await LessonTestClient.MoveAsync(client, lessonId, "in_review");
        Assert.DoesNotContain(own.Id, await LibraryAsync());
        using var published = await LessonTestClient.MoveAsync(_admin, lessonId, "published");

        Assert.Equal(["lesson_not_ready"], await ApiTestClient.ErrorCodesAsync(refused));
        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
        var library = await LibraryAsync();
        Assert.Contains(own.Id, library);
        Assert.DoesNotContain(foreign.Id, library);
    }

    [Fact]
    public async Task ThereIsALimitAlsoAtTheSameMoment()
    {
        await Parallel.ForEachAsync(Enumerable.Range(0, ProposalService.MaxOpen + 5), new ParallelOptions { MaxDegreeOfParallelism = AtOnce, CancellationToken = Token }, async (_, _) =>
            await UseAsync(proposals => proposals.CreateAsync(_maker, "idea", Element(ProposalExamples.Idea()), null, Token)));

        var open = (await _contributor.GetFromJsonAsync<List<ProposalListItem>>($"{Address}?status=open", Token))!;
        Assert.Equal(ProposalService.MaxOpen, open.Count);
        Assert.Equal(open.OrderBy(proposal => proposal.CreatedAt).Select(proposal => proposal.CreatedAt), open.Select(proposal => proposal.CreatedAt));
        await UseAsync(async proposals =>
        {
            Assert.Equal("too_many_open_proposals", (await proposals.CreateAsync(_maker, "idea", Element(ProposalExamples.Idea()), null, Token)).Error);
            Assert.Null((await proposals.WithdrawAsync(_maker, open[0].Id, Token)).Error);
            Assert.Null((await proposals.CreateAsync(_maker, "idea", Element(ProposalExamples.Idea()), null, Token)).Error);
        });
    }

    [Theory]
    [InlineData("?status=lost", "invalid_status")]
    [InlineData("?kind=lesson", "unknown_kind")]
    public async Task AnUnknownFilterIsRefused(string query, string code)
    {
        using var response = await _admin.GetAsync(Address + query, Token);

        Assert.Equal([code], await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    public async Task OnlyUnusedUploadsAreDeletedAfterThirtyDays()
    {
        var old = DateTimeOffset.UtcNow.AddDays(-31);
        var unused = await UploadAsync(_maker.StaffId, old);
        var recent = await UploadAsync(_maker.StaffId);
        var proposed = await UploadAsync(_maker.StaffId, old);
        var inLibrary = await UploadAsync(null, old);
        var inLesson = await UploadAsync(_maker.StaffId, old);
        await MakeAsync("coloring-picture", ProposalExamples.ColoringPicture(proposed.Name));
        await PackTestData.SeedVersionAsync(factory, PackTestData.ContentWithImage(inLesson.Name));

        using var scope = _host.Services.CreateScope();
        var storage = scope.ServiceProvider.GetRequiredService<IMediaStorage>();
        await ApiTestClient.QueryDatabaseAsync(_host, db => WaitingUploads.DeleteUnusedAsync(db, storage, DateTimeOffset.UtcNow, Token));

        Guid[] all = [unused.Id, recent.Id, proposed.Id, inLibrary.Id, inLesson.Id];
        var left = await ApiTestClient.QueryDatabaseAsync(factory, db => db.MediaAssets.Where(asset => all.Contains(asset.Id)).Select(asset => asset.Id).ToListAsync(Token));
        Assert.Equal(all.Skip(1).ToHashSet(), left.ToHashSet());
        Assert.Null(await storage.OpenReadAsync(PictureFiles.KeyOf(unused.Name), Token));
        await using var kept = await storage.OpenReadAsync(PictureFiles.KeyOf(proposed.Name), Token);
        Assert.NotNull(kept);
    }

    private async Task<(ProposalMaker Maker, HttpClient Client)> ContributorAsync()
    {
        var account = await StaffTestAccounts.SeedAsync(factory, StaffRole.Contributor, AccessState.Approved);
        return (new ProposalMaker(account.Id, StaffRole.Contributor, Tool), await StaffTestAccounts.SignInAsync(_host, account));
    }

    private async Task<Guid> MakeAsync(string kind, JsonObject content, string? basedOn = null)
    {
        var id = Guid.Empty;
        await UseAsync(async proposals =>
        {
            var made = await proposals.CreateAsync(_maker, kind, Element(content), basedOn, Token);
            Assert.Null(made.Error);
            id = made.Proposal!.Id;
        });
        return id;
    }

    private async Task UseAsync(Func<ProposalService, Task> use)
    {
        using var scope = _host.Services.CreateScope();
        await use(scope.ServiceProvider.GetRequiredService<ProposalService>());
    }

    private static JsonElement Element(JsonObject content) => JsonElement.Parse(content.ToJsonString());

    private static async Task<ProposalResponse> ReadAsync(HttpClient client, Guid id) =>
        (await client.GetFromJsonAsync<ProposalResponse>($"{Address}/{id}", Token))!;

    private async Task<HttpResponseMessage> AcceptAsync(Guid id, bool evenIfNewer = false, string? hash = null) =>
        await _admin.PostAsJsonAsync($"{Address}/{id}/accept", new { contentHash = hash ?? (await ReadAsync(_admin, id)).ContentHash, evenIfNewer }, Token);

    private async Task<ProposalResponse> AcceptedAsync(Guid id)
    {
        using var response = await AcceptAsync(id);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await ApiTestClient.ReadAsync<ProposalResponse>(response);
    }

    private async Task<List<Guid>> LibraryAsync() =>
        (await _admin.GetFromJsonAsync<List<MediaAssetResponse>>("/staff/media?kind=image", Token))!.ConvertAll(asset => asset.Id);

    private async Task<(Guid Id, string Name)> UploadAsync(Guid? ownerId, DateTimeOffset? at = null)
    {
        var name = $"{Guid.NewGuid():D}.webp";
        var asset = new MediaAsset
        {
            Id = Guid.CreateVersion7(),
            R2Key = PictureFiles.KeyOf(name),
            Kind = MediaKind.Image,
            Bytes = 64,
            OwnerId = ownerId,
            UploadedAt = at ?? DateTimeOffset.UtcNow,
            MadeWith = Tool,
        };
        using var scope = _host.Services.CreateScope();
        using var content = new MemoryStream(new byte[64]);
        await scope.ServiceProvider.GetRequiredService<IMediaStorage>().SaveAsync(asset.R2Key, content, "image/webp", Token);
        await ApiTestClient.QueryDatabaseAsync(factory, db =>
        {
            db.Add(asset);
            return db.SaveChangesAsync(Token);
        });
        return (asset.Id, name);
    }

    private void AssertNothingIsPublished() => Assert.False(Directory.Exists(Path.Combine(_root.Path, "packs")));
}
