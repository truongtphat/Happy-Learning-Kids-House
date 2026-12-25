using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Tests.Security;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AccessRequestTests(PostgresApiFactory factory)
{
    private const string WrongWord = "not theword";

    [Fact]
    public async Task APersonAsksTellsTheCheckWordAndIsLetIn()
    {
        using var admin = await AdminAsync();
        var account = await AiAccessClient.AskAsync(factory, admin);
        using var person = await AiAccessClient.SignInAsync(factory, account.Email);

        var waiting = await AiAccessClient.MeAsync(person);
        Assert.Equal(("contributor", "waiting"), (waiting.Role, waiting.AccessState));
        Assert.Empty(waiting.Areas);
        Assert.NotNull(waiting.CheckWord);

        using var approval = await AiAccessClient.ApproveAsync(admin, account.Id, waiting.CheckWord!.ToUpperInvariant(), AiAreas.Ideas);
        Assert.Equal(HttpStatusCode.OK, approval.StatusCode);

        var approved = await AiAccessClient.MeAsync(person);
        Assert.Equal("approved", approved.AccessState);
        Assert.Equal([AiAreas.Ideas], approved.Areas);
        Assert.Null(approved.CheckWord);
        Assert.Equal(
            [SecurityEvents.AccessRequested, SecurityEvents.AccessApproved],
            await EventsAsync(account.Id));
    }

    [Fact]
    public async Task ADeclinedPersonSeesTheNote()
    {
        using var admin = await AdminAsync();
        var account = await AiAccessClient.AskAsync(factory, admin);

        using var answer = await admin.PostAsJsonAsync(
            $"/staff/ai-access/people/{account.Id}/decline",
            new { note = "Please call me first." },
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.OK, answer.StatusCode);
        using var person = await AiAccessClient.SignInAsync(factory, account.Email);
        var me = await AiAccessClient.MeAsync(person);
        Assert.Equal(("declined", "Please call me first."), (me.AccessState, me.Note));
        using var resume = await PatchAsync(admin, account.Id, new { paused = false });
        Assert.Equal(HttpStatusCode.Conflict, resume.StatusCode);
    }

    [Fact]
    [Trait(Attack.Number, "A1")]
    public async Task OnlyAnApprovedAccountHasAccess()
    {
        using var admin = await AdminAsync();
        var account = await AiAccessClient.AskAsync(factory, admin);
        Assert.Empty(await AreasAsync(account.Id));

        // Resuming must not be a way around the check word.
        using var resumedWhileWaiting = await PatchAsync(admin, account.Id, new { paused = false });
        Assert.Equal(HttpStatusCode.Conflict, resumedWhileWaiting.StatusCode);
        Assert.Empty(await AreasAsync(account.Id));

        var checkWord = (await AiAccessClient.FindAsync(factory, account.Email))!.CheckWord;
        using var approval = await AiAccessClient.ApproveAsync(admin, account.Id, checkWord, AiAreas.Scenes);
        Assert.Equal([AiAreas.Scenes], await AreasAsync(account.Id));

        using var paused = await PatchAsync(admin, account.Id, new { paused = true });
        Assert.Empty(await AreasAsync(account.Id));

        using var resumed = await PatchAsync(admin, account.Id, new { paused = false, areas = new[] { AiAreas.Ideas } });
        Assert.Equal([AiAreas.Ideas], await AreasAsync(account.Id));

        await AiAccessClient.SetAsync(admin, accessOn: false, requestsOn: true);
        Assert.Empty(await AreasAsync(account.Id));
    }

    [Theory]
    [Trait(Attack.Number, "A2")]
    [InlineData("role", "admin")]
    [InlineData("accessState", "approved")]
    [InlineData("id", "7d1f8a52-3a0c-4c53-9d3f-0f3b3f1d2c11")]
    [InlineData("checkWord", "apple apple")]
    public async Task ExtraFieldsAreRefused(string field, string value)
    {
        using var admin = await AdminAsync();
        await AiAccessClient.SetAsync(admin, accessOn: true, requestsOn: true);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        var email = ApiTestClient.NewEmail();
        var body = AiAccessClient.RequestBody(email);
        body[field] = value;

        using var response = await AiAccessClient.RequestAsync(anonymous, body);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Null(await AiAccessClient.FindAsync(factory, email));
    }

    [Theory]
    [InlineData("name", " ", AiAccessErrors.InvalidName)]
    [InlineData("name", "Anh\u202Enimda", AiAccessErrors.InvalidName)]
    [InlineData("name", "Anh\0", AiAccessErrors.InvalidName)]
    [InlineData("email", "a\0b@example.com", "invalid_email")]
    [InlineData("password", "short", "weak_password")]
    [InlineData("reason", "", AiAccessErrors.InvalidReason)]
    [InlineData("areas", null, AiAccessErrors.InvalidAreas)]
    [InlineData("termsVersion", "old", AiAccessErrors.TermsRequired)]
    public async Task AnInvalidRequestSaysWhatIsWrong(string field, string? value, string expected)
    {
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        var body = AiAccessClient.RequestBody(ApiTestClient.NewEmail());
        body[field] = value;

        using var response = await AiAccessClient.RequestAsync(anonymous, body);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal([expected], await ApiTestClient.ErrorCodesAsync(response));
    }

    [Fact]
    [Trait(Attack.Number, "A4")]
    public async Task AKnownEmailLooksLikeAnUnknownOneAndIsNotChanged()
    {
        const int Rounds = 15;
        using var admin = await AdminAsync();
        await AiAccessClient.SetAsync(admin, accessOn: true, requestsOn: true);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        var victim = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        var before = await AiAccessClient.FindAsync(factory, victim.Email);
        List<double> known = [], unknown = [];

        for (var round = 0; round < Rounds; round++)
        {
            known.Add(await TimeRequestAsync(anonymous, victim.Email));
            unknown.Add(await TimeRequestAsync(anonymous, ApiTestClient.NewEmail()));
        }

        // Without the slow password step a call takes a small part of the time.
        Assert.InRange(Median(known) / Median(unknown), 0.5, 2);
        Assert.Equivalent(before, await AiAccessClient.FindAsync(factory, victim.Email), strict: true);
        await DeleteWaitingAsync();
    }

    [Fact]
    [Trait(Attack.Number, "A5")]
    public async Task GuessingTheCheckWordAtOnceEndsTheRequest()
    {
        using var admin = await AdminAsync();
        var account = await AiAccessClient.AskAsync(factory, admin);
        var checkWord = (await AiAccessClient.FindAsync(factory, account.Email))!.CheckWord;

        var answers = await Attack.AtOnceAsync(() => AiAccessClient.ApproveAsync(admin, account.Id, WrongWord, AiAreas.Scenes));

        Assert.Equal(CheckWord.MaxMisses, answers.Count(answer => answer == HttpStatusCode.BadRequest));
        Assert.Equal(Attack.CallsAtOnce - CheckWord.MaxMisses, answers.Count(answer => answer == HttpStatusCode.Conflict));
        using var tooLate = await AiAccessClient.ApproveAsync(admin, account.Id, checkWord, AiAreas.Scenes);
        Assert.Equal(HttpStatusCode.Conflict, tooLate.StatusCode);
        Assert.Equal(AccessState.Declined, (await AiAccessClient.FindAsync(factory, account.Email))!.AccessState);
    }

    [Fact]
    [Trait(Attack.Number, "A5")]
    public async Task TheAdminNeverSeesTheCheckWord()
    {
        using var admin = await AdminAsync();
        var account = await AiAccessClient.AskAsync(factory, admin);
        var checkWord = (await AiAccessClient.FindAsync(factory, account.Email))!.CheckWord!;

        var people = await admin.GetStringAsync("/staff/ai-access/people", TestContext.Current.CancellationToken);
        using var wrong = await AiAccessClient.ApproveAsync(admin, account.Id, null, AiAreas.Scenes);
        var answer = await wrong.Content.ReadAsStringAsync(TestContext.Current.CancellationToken);

        Assert.Contains(account.Email, people, StringComparison.Ordinal);
        Assert.DoesNotContain(checkWord, people, StringComparison.Ordinal);
        Assert.DoesNotContain(checkWord, answer, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task ClosedRequestsMakeNoAccount(bool accessOn, bool requestsOn)
    {
        using var admin = await AdminAsync();
        await AiAccessClient.SetAsync(admin, accessOn, requestsOn);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        var email = ApiTestClient.NewEmail();

        using var response = await AiAccessClient.RequestAsync(anonymous, AiAccessClient.RequestBody(email));
        var info = await anonymous.GetFromJsonAsync<AccessRequestInfo>("/ai-access/requests", TestContext.Current.CancellationToken);

        Assert.Equal([AiAccessErrors.RequestsClosed], await ApiTestClient.ErrorCodesAsync(response));
        Assert.Null(await AiAccessClient.FindAsync(factory, email));
        Assert.False(info!.IsOpen);
    }

    [Fact]
    public async Task OneAddressMayAskThreeTimesAnHour()
    {
        using var admin = await AdminAsync();
        await AiAccessClient.SetAsync(admin, accessOn: true, requestsOn: true);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        var address = Attack.RandomAddress();

        var answers = await Attack.AtOnceAsync(
            () => AiAccessClient.RequestAsync(anonymous, AiAccessClient.RequestBody(ApiTestClient.NewEmail()), address),
            calls: 10);

        Assert.Equal(3, answers.Count(answer => answer == HttpStatusCode.Accepted));
        Assert.Equal(7, answers.Count(answer => answer == HttpStatusCode.TooManyRequests));
        await DeleteWaitingAsync();
    }

    [Fact]
    public async Task AtMostAHundredRequestsWaitEvenWhenManyComeAtOnce()
    {
        using var admin = await AdminAsync();
        await AiAccessClient.SetAsync(admin, accessOn: true, requestsOn: true);
        using var anonymous = ApiTestClient.CreateAnonymousClient(factory);
        await DeleteWaitingAsync();
        await SeedPeopleAsync(95, AccessState.Waiting, DateTimeOffset.UtcNow);

        var answers = await Attack.AtOnceAsync(
            () => AiAccessClient.RequestAsync(anonymous, AiAccessClient.RequestBody(ApiTestClient.NewEmail())),
            calls: 20);

        Assert.Equal(5, answers.Count(answer => answer == HttpStatusCode.Accepted));
        Assert.Equal(15, answers.Count(answer => answer == HttpStatusCode.Conflict));
        await DeleteWaitingAsync();
    }

    [Fact]
    public async Task OldRequestsAreDeletedAndEverythingElseStays()
    {
        var now = DateTimeOffset.UtcNow;
        var gone = (await SeedPeopleAsync(1, AccessState.Waiting, now.AddDays(-31)))
            .Concat(await SeedPeopleAsync(1, AccessState.Declined, now.AddDays(-91))).ToList();
        var kept = (await SeedPeopleAsync(1, AccessState.Waiting, now.AddDays(-29)))
            .Concat(await SeedPeopleAsync(1, AccessState.Declined, now.AddDays(-89)))
            .Concat(await SeedPeopleAsync(1, AccessState.Approved, now.AddDays(-400)))
            .Concat(await SeedPeopleAsync(1, AccessState.Paused, now.AddDays(-400))).ToList();

        var left = await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            await AiAccessCleanup.DeleteOldAsync(db, now, TestContext.Current.CancellationToken);
            return await db.StaffUsers.Where(staff => gone.Contains(staff.Id) || kept.Contains(staff.Id))
                .Select(staff => staff.Id)
                .ToListAsync(TestContext.Current.CancellationToken);
        });

        Assert.Equal(kept.Order(), left.Order());
    }

    [Fact]
    public async Task OnlyTheAdminOfTheListCannotBeChanged()
    {
        using var admin = await AdminAsync();
        var other = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        var author = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        var guest = await AiAccessClient.AddGuestAsync(admin);

        using var pausedAdmin = await PatchAsync(admin, other.Id, new { paused = true });
        using var pausedAuthor = await PatchAsync(admin, author.Id, new { paused = true, areas = new[] { AiAreas.Lessons } });
        using var pausedGuest = await PatchAsync(admin, guest.Id, new { paused = true });
        using var nothing = await PatchAsync(admin, author.Id, new { });

        Assert.Equal(HttpStatusCode.Conflict, pausedAdmin.StatusCode);
        Assert.Equal(HttpStatusCode.OK, pausedAuthor.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, pausedGuest.StatusCode);
        Assert.Equal([AiAccessErrors.NothingToChange], await ApiTestClient.ErrorCodesAsync(nothing));
        // A pause is about AI tools only; the author's work in the Studio goes on.
        using var studio = await StaffTestAccounts.SignInAsync(factory, author);
        using var lessons = await studio.GetAsync("/staff/lessons", TestContext.Current.CancellationToken);
        Assert.Equal(HttpStatusCode.OK, lessons.StatusCode);
    }

    [Fact]
    public async Task TheLogHasCodesOnly()
    {
        using var admin = await AdminAsync();
        var account = await AiAccessClient.AskAsync(factory, admin);

        var log = await admin.GetStringAsync("/staff/ai-access/log", TestContext.Current.CancellationToken);

        Assert.Contains(account.Id.ToString(), log, StringComparison.Ordinal);
        Assert.DoesNotContain("@", log, StringComparison.Ordinal);
        Assert.DoesNotContain("Minh Anh", log, StringComparison.Ordinal);
    }

    private async Task<HttpClient> AdminAsync() =>
        await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin));

    private static Task<HttpResponseMessage> PatchAsync(HttpClient admin, Guid id, object body) =>
        admin.PatchAsJsonAsync($"/staff/ai-access/people/{id}", body, TestContext.Current.CancellationToken);

    private Task<IReadOnlyList<string>> AreasAsync(Guid staffId) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => new AiAccessCheck(db).AreasOfAsync(staffId, TestContext.Current.CancellationToken));

    private Task<List<string>> EventsAsync(Guid staffId) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.SecurityEvents
            .Where(entry => entry.StaffId == staffId)
            .OrderBy(entry => entry.At)
            .Select(entry => entry.Kind)
            .ToListAsync(TestContext.Current.CancellationToken));

    private static async Task<double> TimeRequestAsync(HttpClient client, string email)
    {
        var started = Stopwatch.GetTimestamp();
        using var response = await AiAccessClient.RequestAsync(client, AiAccessClient.RequestBody(email));
        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
        Assert.Empty(await response.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken));
        return Stopwatch.GetElapsedTime(started).TotalMilliseconds;
    }

    private static double Median(List<double> values) => values.Order().ElementAt(values.Count / 2);

    private Task<int> DeleteWaitingAsync() =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers
            .Where(staff => staff.AccessState == AccessState.Waiting)
            .ExecuteDeleteAsync(TestContext.Current.CancellationToken));

    private Task<List<Guid>> SeedPeopleAsync(int count, AccessState state, DateTimeOffset at) =>
        ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            var people = Enumerable.Range(0, count).Select(_ => new StaffUser
            {
                Id = Guid.NewGuid(),
                Email = ApiTestClient.NewEmail(),
                PasswordHash = "none",
                Role = StaffRole.Contributor,
                AccessState = state,
                RequestedAt = at,
                DecidedAt = state == AccessState.Waiting ? null : at,
            }).ToList();
            db.StaffUsers.AddRange(people);
            await db.SaveChangesAsync(TestContext.Current.CancellationToken);
            return people.Select(person => person.Id).ToList();
        });
}
