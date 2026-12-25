using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Tests.Lessons;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Integration;

/// <summary>What reaches children is what a person looked at.</summary>
[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class LessonReviewSafetyTests(PostgresApiFactory factory)
{
    private const string Tool = "Claude Code";

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    [Trait(Attack.Number, "D2")]
    public async Task ContentThatChangedAfterItWasShownIsNotPublished()
    {
        using var root = new TempMediaRoot();
        using var app = WithRoot(root);
        using var author = await ClientAsync(app, StaffRole.Author);
        using var reviewer = await ClientAsync(app, StaffRole.Reviewer);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.SendReadyLessonAsync(factory, author, lessonId);
        var shown = await LessonTestClient.ReadAsync(reviewer, lessonId);

        using var back = await LessonTestClient.MoveAsync(reviewer, lessonId, "draft", note: "Please change.");
        var changed = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        changed["objective"]!["en"] = "Something else";
        using var saved = await LessonTestClient.SaveAsync(author, lessonId, changed);
        using var sent = await LessonTestClient.MoveAsync(author, lessonId, "in_review");
        using var refused = await LessonTestClient.MoveAsync(reviewer, lessonId, "published", contentHash: shown.ContentHash);
        using var withoutHash = await reviewer.PostAsJsonAsync(
            $"/staff/lessons/{lessonId}/versions/1/transition", new { to = "published" }, Token);

        Assert.Equal(HttpStatusCode.OK, sent.StatusCode);
        Assert.Equal(["changed_since"], await ApiTestClient.ErrorCodesAsync(refused));
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        Assert.Equal(["content_hash_needed"], await ApiTestClient.ErrorCodesAsync(withoutHash));
        Assert.Null(await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));
    }

    [Theory]
    [Trait(Attack.Number, "D3")]
    [InlineData(StaffRole.Author, Tool)]
    [InlineData(StaffRole.Contributor, null)]
    public async Task ANewVersionByHandKeepsTheNeedForAnAdmin(StaffRole firstAuthorRole, string? madeWith)
    {
        using var root = new TempMediaRoot();
        using var app = WithRoot(root);
        using var author = await ClientAsync(app, StaffRole.Author);
        using var reviewer = await ClientAsync(app, StaffRole.Reviewer);
        using var admin = await ClientAsync(app, StaffRole.Admin);
        var firstAuthor = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        if (firstAuthorRole == StaffRole.Contributor)
        {
            await ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers.Where(staff => staff.Id == firstAuthor.Id).ExecuteUpdateAsync(
                setters => setters.SetProperty(staff => staff.Role, firstAuthorRole).SetProperty(staff => staff.AccessState, AccessState.Approved), Token));
        }

        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        await WithDraftsAsync(async drafts =>
        {
            var writer = new DraftWriter(firstAuthor.Id, firstAuthorRole, madeWith);
            Assert.NotNull((await drafts.StartVersionAsync(lessonId, writer, Token)).Version);
            Assert.NotNull((await drafts.SaveAsync(lessonId, 1, JsonElement.Parse(content.ToJsonString()), writer, Token)).Version);
        });

        await LessonTestClient.StartVersionAsync(author, lessonId);
        using var savedByHand = await LessonTestClient.SaveAsync(author, lessonId, content, version: 2);
        using var sent = await LessonTestClient.MoveAsync(author, lessonId, "in_review", version: 2);
        using var refused = await LessonTestClient.MoveAsync(reviewer, lessonId, "published", version: 2);

        Assert.Equal(madeWith, (await LessonTestClient.ReadAsync(author, lessonId, version: 2)).MadeWith);
        Assert.Equal(["admin_needed"], await ApiTestClient.ErrorCodesAsync(refused));
        using var published = await LessonTestClient.MoveAsync(admin, lessonId, "published", version: 2);
        Assert.Equal(HttpStatusCode.OK, published.StatusCode);
    }

    [Fact]
    [Trait(Attack.Number, "D7")]
    public async Task WhatWasCheckedIsSavedAndNotWhatWasSent()
    {
        using var author = await ClientAsync(factory, StaffRole.Author);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.StartVersionAsync(author, lessonId);

        using var twice = await SendRawAsync(author, lessonId, """{"objective":{"en":"Shown","en":"Hidden"}}""");
        using var unknown = await SendRawAsync(author, lessonId, """{"objective":{"en":"Shown"},"script":"x"}""");
        using var half = await SendRawAsync(author, lessonId, """{"objective":{"en":"\ud800"}}""");
        using var zero = await SendRawAsync(author, lessonId, """{"objective":{"en":"a\u0000b"}}""");

        Assert.All([twice, unknown, half, zero], response => Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode));
        Assert.Equal(["invalid_content"], await ApiTestClient.ErrorCodesAsync(unknown));
        Assert.Equal(("unknown_field", "script"), await FirstProblemAsync(unknown));
        Assert.Equal("{}", (await LessonTestClient.ReadAsync(author, lessonId)).Content.GetRawText());
    }

    [Fact]
    [Trait(Attack.Number, "D8")]
    public async Task EveryWayToReviewAndPublishRunsTheCheck()
    {
        using var root = new TempMediaRoot();
        using var app = WithRoot(root);
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(app, admin);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.StartVersionAsync(client, lessonId);
        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        content["objective"]!["vi"] = "Vào www.example.com nhé";
        using var saved = await LessonTestClient.SaveAsync(client, lessonId, content);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);

        using var throughTheApi = await LessonTestClient.MoveAsync(client, lessonId, "in_review");
        Assert.Equal(["lesson_not_ready"], await ApiTestClient.ErrorCodesAsync(throughTheApi));
        Assert.Equal(("link", "objective.vi"), await FirstProblemAsync(throughTheApi));
        await WithDraftsAsync(async drafts =>
        {
            var direct = await drafts.SendToReviewAsync(lessonId, 1, null, new DraftWriter(admin.Id, StaffRole.Admin, Tool), Token);
            Assert.Equal(DraftProblem.NotReady, direct.Problem);
        });

        // Even when it stands in review already, for example from before this rule.
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.LessonVersions.Where(version => version.LessonId == lessonId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(version => version.Status, LessonVersionStatus.InReview), Token));
        using var published = await LessonTestClient.MoveAsync(client, lessonId, "published");
        Assert.Equal(["lesson_not_ready"], await ApiTestClient.ErrorCodesAsync(published));
        Assert.Null(await LessonTestData.CurrentPublishedVersionAsync(factory, lessonId));
    }

    [Fact]
    public async Task PicturesMustBeUploadedAndOneGoalMustBeKnown()
    {
        using var author = await ClientAsync(factory, StaffRole.Author);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.StartVersionAsync(author, lessonId);
        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        content["curriculum"] = LessonTestClient.Goals($"unknown-{Guid.NewGuid():N}");
        content["activities"]![0]!["choices"]![1]!["image"] = "not-uploaded.webp";
        using var saved = await LessonTestClient.SaveAsync(author, lessonId, content);

        using var refused = await LessonTestClient.MoveAsync(author, lessonId, "in_review");

        Assert.Equal(
            [("unknown_goal", "curriculum"), ("missing_media", "activities.0.choices.1.image")],
            await ProblemsAsync(refused));
    }

    [Fact]
    public async Task TheReviewerSeesWhatIsUnclear()
    {
        using var author = await ClientAsync(factory, StaffRole.Author);
        var lessonId = await LessonTestData.SeedLessonAsync(factory);
        await LessonTestClient.StartVersionAsync(author, lessonId);
        var content = await LessonTestClient.ReadyContentAsync(factory, lessonId);
        content["objective"]!["en"] = "Find us on Zalo";
        using var saved = await LessonTestClient.SaveAsync(author, lessonId, content);
        Assert.Empty((await LessonTestClient.ReadAsync(author, lessonId)).ReviewNotes);

        using var sent = await LessonTestClient.MoveAsync(author, lessonId, "in_review");

        var note = Assert.Single((await LessonTestClient.ReadAsync(author, lessonId)).ReviewNotes);
        Assert.Equal(("maybe_link", "objective.en"), (note.Code, note.Path));
    }

    private WebApplicationFactory<Program> WithRoot(TempMediaRoot root) =>
        factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));

    private async Task<HttpClient> ClientAsync(WebApplicationFactory<Program> app, StaffRole role) =>
        await StaffTestAccounts.SignInAsync(app, await StaffTestAccounts.SeedAsync(factory, role));

    private async Task WithDraftsAsync(Func<LessonDraftService, Task> use)
    {
        using var scope = factory.Services.CreateScope();
        await use(scope.ServiceProvider.GetRequiredService<LessonDraftService>());
    }

    private static async Task<HttpResponseMessage> SendRawAsync(HttpClient client, Guid lessonId, string content)
    {
        using var body = new StringContent($"{{\"content\":{content}}}", Encoding.UTF8, "application/json");
        return await client.PutAsync($"/staff/lessons/{lessonId}/versions/1", body, Token);
    }

    private static async Task<(string Code, string Path)> FirstProblemAsync(HttpResponseMessage response) =>
        (await ProblemsAsync(response))[0];

    private static async Task<List<(string Code, string Path)>> ProblemsAsync(HttpResponseMessage response) =>
        JsonNode.Parse(await response.Content.ReadAsStringAsync(Token))!["problems"]!.AsArray()
            .Select(problem => ((string)problem!["code"]!, (string)problem["path"]!)).ToList();
}
