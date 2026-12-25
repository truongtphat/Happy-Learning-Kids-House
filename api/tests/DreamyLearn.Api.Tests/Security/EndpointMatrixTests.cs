using Microsoft.Extensions.Options;
using DreamyLearn.Api.Features.Hardening;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Security;

[Flags]
public enum Callers
{
    None = 0,
    Anonymous = 1,
    Parent = 2,
    Author = 4,
    Reviewer = 8,
    Admin = 16,
    ContributorWaiting = 32,
    ContributorApproved = 64,
    ContributorDeclined = 128,
    ContributorPaused = 256,
    Guest = 512,
    Staff = Author | Reviewer | Admin,
    Contributors = ContributorWaiting | ContributorApproved | ContributorDeclined | ContributorPaused,
    Everyone = Anonymous | Parent | Staff | Contributors | Guest,
}

// Who may call which address. The addresses come from the running app: a new one without a row here fails.
[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class EndpointMatrixTests(PostgresApiFactory factory)
{
    private static readonly Dictionary<string, Callers> _allowed = new(StringComparer.Ordinal)
    {
        ["GET /health"] = Callers.Everyone,
        ["GET /catalog"] = Callers.Everyone,
        ["POST /metrics"] = Callers.Everyone,
        ["POST /auth/register"] = Callers.Everyone,
        ["POST /auth/login"] = Callers.Everyone,
        ["POST /auth/refresh"] = Callers.Everyone,
        ["POST /auth/logout"] = Callers.Everyone,
        ["POST /device/link"] = Callers.Everyone,
        ["POST /device/sync"] = Callers.Everyone,
        ["POST /staff/login"] = Callers.Everyone,
        ["POST /staff/refresh"] = Callers.Everyone,
        ["POST /staff/logout"] = Callers.Everyone,
        // Program.cs opens this one only on a developer's computer.
        ["GET /openapi/{documentName}.json"] = Callers.Everyone,

        ["GET /account/export"] = Callers.Parent,
        ["DELETE /account"] = Callers.Parent,
        ["GET /account/grown-up-pin"] = Callers.Parent,
        ["PUT /account/grown-up-pin"] = Callers.Parent,
        ["GET /children"] = Callers.Parent,
        ["POST /children"] = Callers.Parent,
        ["PUT /children/{id:guid}"] = Callers.Parent,
        ["DELETE /children/{id:guid}"] = Callers.Parent,
        ["PUT /children/{id:guid}/time-limit"] = Callers.Parent,
        ["PUT /children/{id:guid}/pin"] = Callers.Parent,
        ["DELETE /children/{id:guid}/pin"] = Callers.Parent,
        ["POST /children/{id:guid}/pin/verify"] = Callers.Parent,
        ["GET /children/{id:guid}/summary"] = Callers.Parent,
        ["GET /children/{id:guid}/lesson-record"] = Callers.Parent,
        ["PUT /children/{id:guid}/path"] = Callers.Parent,
        ["GET /children/{id:guid}/pass"] = Callers.Parent,
        ["PUT /children/{id:guid}/pass"] = Callers.Parent,
        ["DELETE /children/{id:guid}/pass"] = Callers.Parent,
        ["POST /children/{id:guid}/link-codes"] = Callers.Parent,
        ["GET /children/{id:guid}/devices"] = Callers.Parent,
        ["DELETE /children/{id:guid}/devices/{deviceId:guid}"] = Callers.Parent,
        ["GET /paths"] = Callers.Parent,
        ["POST /paths"] = Callers.Parent,
        ["PUT /paths/{id:guid}"] = Callers.Parent,
        ["DELETE /paths/{id:guid}"] = Callers.Parent,
        ["POST /sync"] = Callers.Parent,

        ["GET /ai-access/requests"] = Callers.Everyone,
        ["POST /ai-access/requests"] = Callers.Everyone,
        ["POST /staff/password-reset"] = Callers.Everyone,
        // These three check the ticket or the session themselves; see SecondStepTests.
        ["POST /staff/second-step"] = Callers.Everyone,
        ["POST /staff/second-step/setup"] = Callers.Everyone,
        ["POST /staff/second-step/setup/confirm"] = Callers.Everyone,

        ["GET /staff/me"] = Callers.Staff | Callers.Contributors,
        ["GET /staff/second-step"] = Callers.Staff,
        ["POST /staff/confirm-password"] = Callers.Staff,
        // The package checks tool, way back and code; see AiSignInTests.
        ["GET /connect/authorize"] = Callers.Everyone,
        ["POST /connect/token"] = Callers.Everyone,
        // Only a connection of an AI tool gets in, and none of these callers is one; see AiTokenTests.
        ["POST /mcp"] = Callers.None,
        ["GET /mcp"] = Callers.None,
        ["DELETE /mcp"] = Callers.None,
        ["POST /mcp/guest"] = Callers.Guest,
        ["GET /mcp/guest"] = Callers.Guest,
        ["DELETE /mcp/guest"] = Callers.Guest,
        // The secret in the address is the permission.
        ["PUT /mcp/uploads/{secret}"] = Callers.Everyone,
        ["GET /staff/ai-usage"] = Callers.Staff | Callers.ContributorApproved,
        ["GET /staff/ai-connect/{id:guid}"] = Callers.Staff | Callers.Contributors,
        ["POST /staff/ai-connect/{id:guid}"] = Callers.Staff | Callers.Contributors,
        ["GET /staff/ai-connections"] = Callers.Staff | Callers.Contributors,
        ["DELETE /staff/ai-connections/{id:guid}"] = Callers.Staff | Callers.Contributors,
        ["GET /staff/ai-access/people"] = Callers.Admin,
        ["POST /staff/ai-access/people/{id:guid}/approve"] = Callers.Admin,
        ["POST /staff/ai-access/people/{id:guid}/decline"] = Callers.Admin,
        ["PATCH /staff/ai-access/people/{id:guid}"] = Callers.Admin,
        ["POST /staff/ai-access/people/{id:guid}/password-link"] = Callers.Admin,
        ["GET /staff/ai-access/guests"] = Callers.Admin,
        ["POST /staff/ai-access/guests"] = Callers.Admin,
        ["DELETE /staff/ai-access/guests/{id:guid}"] = Callers.Admin,
        ["GET /staff/ai-access/settings"] = Callers.Admin,
        ["PUT /staff/ai-access/settings"] = Callers.Admin,
        ["GET /staff/ai-access/log"] = Callers.Admin,
        ["GET /staff/lessons"] = Callers.Staff,
        ["GET /staff/levels"] = Callers.Staff,
        ["GET /staff/goals"] = Callers.Staff,
        ["GET /staff/lessons/{lessonId:guid}"] = Callers.Staff,
        ["GET /staff/inbox/lessons"] = Callers.Staff | Callers.ContributorApproved,
        ["GET /staff/lessons/{lessonId:guid}/versions/{version:int}"] = Callers.Staff | Callers.ContributorApproved,
        ["GET /staff/lessons/{lessonId:guid}/versions/{version:int}/pack-check"] = Callers.Staff,
        ["POST /staff/lessons/{lessonId:guid}/versions/{version:int}/transition"] = Callers.Staff,
        ["GET /staff/lessons/{lessonId:guid}/versions/{version:int}/tts/plan"] = Callers.Staff,
        ["GET /staff/media"] = Callers.Staff,
        ["GET /staff/media/{mediaId:guid}/content"] = Callers.Staff | Callers.ContributorApproved,
        ["GET /staff/voices"] = Callers.Staff,
        ["POST /staff/lessons"] = Callers.Author | Callers.Admin,
        ["POST /staff/lessons/draft"] = Callers.Author | Callers.Admin,
        ["POST /staff/lessons/{lessonId:guid}/versions"] = Callers.Author | Callers.Admin,
        ["PUT /staff/lessons/{lessonId:guid}/versions/{version:int}"] = Callers.Author | Callers.Admin,
        ["POST /staff/media"] = Callers.Author | Callers.Admin,
        ["POST /staff/lessons/{lessonId:guid}/versions/{version:int}/tts"] = Callers.Reviewer | Callers.Admin,
        ["GET /staff/art-corner"] = Callers.Admin,
        ["POST /staff/art-corner/pictures"] = Callers.Admin,
        ["PATCH /staff/art-corner/pictures/{id:guid}"] = Callers.Admin,
        ["PUT /staff/art-corner/pictures/order"] = Callers.Admin,
        ["DELETE /staff/art-corner/pictures/{id:guid}"] = Callers.Admin,
        ["PUT /staff/art-corner/kit"] = Callers.Admin,
        ["POST /staff/art-corner/publish"] = Callers.Admin,
        ["GET /staff/islands"] = Callers.Admin,
        ["PUT /staff/islands/{id:guid}/scene"] = Callers.Admin,
        ["PUT /staff/islands/{id:guid}/levels/order"] = Callers.Admin,
        ["POST /staff/levels"] = Callers.Admin,
        ["GET /staff/proposals"] = Callers.Staff | Callers.ContributorApproved,
        ["GET /staff/proposals/{id:guid}"] = Callers.Staff | Callers.ContributorApproved,
        ["POST /staff/proposals/{id:guid}/accept"] = Callers.Admin,
        ["POST /staff/proposals/{id:guid}/decline"] = Callers.Admin,
        ["PUT /staff/lessons/{id:guid}/scene"] = Callers.Admin,
        ["GET /staff/scenes"] = Callers.Admin,
        ["POST /staff/scenes"] = Callers.Admin,
        ["GET /staff/scenes/{id:guid}"] = Callers.Admin,
        ["PUT /staff/scenes/{id:guid}/draft"] = Callers.Admin,
        ["POST /staff/scenes/{id:guid}/publish"] = Callers.Admin,
        ["POST /staff/scenes/{id:guid}/versions/{version:int}/restore"] = Callers.Admin,
        ["POST /staff/scenes/{id:guid}/archive"] = Callers.Admin,
        ["POST /staff/scenes/{id:guid}/unarchive"] = Callers.Admin,
        ["POST /staff/voices"] = Callers.Admin,
        ["PUT /staff/voices/{id:guid}"] = Callers.Admin,
        ["DELETE /staff/voices/{id:guid}"] = Callers.Admin,
    };

    [Fact]
    [Trait(Attack.Number, "C1")]
    public void EveryAddressHasADecidedRule()
    {
        var addresses = Addresses();

        Assert.Empty(addresses.Except(_allowed.Keys));
        Assert.Empty(_allowed.Keys.Except(addresses));
    }

    [Fact]
    [Trait(Attack.Number, "D12")]
    public void ProposalsAreDecidedOneByOne()
    {
        var deciding = Addresses().Where(address => address.Contains("/proposals", StringComparison.Ordinal) && !address.StartsWith("GET ", StringComparison.Ordinal));

        Assert.Equal(
            ["POST /staff/proposals/{id:guid}/accept", "POST /staff/proposals/{id:guid}/decline"],
            deciding.Order(StringComparer.Ordinal));
    }

    [Theory]
    [Trait(Attack.Number, "C1")]
    [InlineData(Callers.Anonymous)]
    [InlineData(Callers.Parent)]
    [InlineData(Callers.Author)]
    [InlineData(Callers.Reviewer)]
    [InlineData(Callers.Admin)]
    [InlineData(Callers.ContributorWaiting)]
    [InlineData(Callers.ContributorApproved)]
    [InlineData(Callers.ContributorDeclined)]
    [InlineData(Callers.ContributorPaused)]
    [InlineData(Callers.Guest)]
    public async Task EachKindOfPersonReachesOnlyTheirAddresses(Callers caller)
    {
        using var client = await ClientAsync(caller);
        var wrong = new List<string>();

        foreach (var (address, allowed) in _allowed)
        {
            var reached = await ReachesAsync(client, address);
            if (reached != allowed.HasFlag(caller))
            {
                wrong.Add($"{address}: {caller} {(reached ? "gets in" : "is refused")}");
            }
        }

        Assert.Empty(wrong);
    }

    // The Studio and the kids app call from another address: a method that is missing here fails only in a browser.
    [Fact]
    public void BrowsersMayUseEveryMethod()
    {
        var services = new ServiceCollection().AddKidsCors(["https://studio.example.com"]).BuildServiceProvider();
        var policy = services.GetRequiredService<IOptions<Microsoft.AspNetCore.Cors.Infrastructure.CorsOptions>>()
            .Value.GetPolicy(CorsSettings.PolicyName)!;

        var used = Addresses().Select(address => address.Split(' ')[0]).Distinct();

        Assert.Empty(used.Except(policy.Methods));
    }

    private List<string> Addresses() => factory.Services.GetServices<EndpointDataSource>()
        .SelectMany(source => source.Endpoints)
        .OfType<RouteEndpoint>()
        .SelectMany(endpoint => endpoint.Metadata.GetRequiredMetadata<HttpMethodMetadata>().HttpMethods
            .Select(method => $"{method} /{endpoint.RoutePattern.RawText!.Trim('/')}"))
        .Distinct()
        .ToList();

    private async Task<HttpClient> ClientAsync(Callers caller) => caller switch
    {
        Callers.Anonymous => ApiTestClient.CreateAnonymousClient(factory),
        Callers.Parent => await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail()),
        Callers.Author => await StaffAsync(StaffRole.Author),
        Callers.Reviewer => await StaffAsync(StaffRole.Reviewer),
        Callers.Admin => await StaffAsync(StaffRole.Admin),
        Callers.ContributorWaiting => await StaffAsync(StaffRole.Contributor, AccessState.Waiting),
        Callers.ContributorApproved => await StaffAsync(StaffRole.Contributor, AccessState.Approved),
        Callers.ContributorDeclined => await StaffAsync(StaffRole.Contributor, AccessState.Declined),
        Callers.ContributorPaused => await StaffAsync(StaffRole.Contributor, AccessState.Paused),
        Callers.Guest => await GuestAsync(),
        _ => throw new ArgumentOutOfRangeException(nameof(caller)),
    };

    private async Task<HttpClient> StaffAsync(StaffRole role, AccessState? state = null) =>
        await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, role, state));

    private async Task<HttpClient> GuestAsync()
    {
        using var admin = await StaffAsync(StaffRole.Admin);
        await AiAccessClient.SetAsync(admin, accessOn: true, requestsOn: false);
        var guest = await AiAccessClient.AddGuestAsync(admin);
        var client = ApiTestClient.CreateAnonymousClient(factory);
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", guest.Key);
        return client;
    }

    // Ids are random and bodies are empty, so an allowed call ends in "not found" or "invalid" and changes nothing.
    private static async Task<bool> ReachesAsync(HttpClient client, string address)
    {
        var parts = address.Split(' ');
        var path = parts[1].Replace("{version:int}", "1", StringComparison.Ordinal)
            .Replace("{documentName}", "v1", StringComparison.Ordinal);
        foreach (var id in new[] { "{id:guid}", "{lessonId:guid}", "{mediaId:guid}", "{deviceId:guid}" })
        {
            path = path.Replace(id, Guid.NewGuid().ToString(), StringComparison.Ordinal);
        }

        using var request = new HttpRequestMessage(new HttpMethod(parts[0]), path);
        if (parts[0] is "POST" or "PUT" or "DELETE")
        {
            request.Content = new StringContent("{}", Encoding.UTF8, "application/json");
        }

        Attack.FromAnotherAddress(request);
        using var response = await client.SendAsync(request, TestContext.Current.CancellationToken);

        // Sent on to a page of the Studio, which this server does not have.
        if (response.RequestMessage!.RequestUri!.Host != client.BaseAddress!.Host)
        {
            return true;
        }

        // Sign-in itself also answers 401 or 403, but only the access check sends no body.
        var refused = response.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden
            && (await response.Content.ReadAsByteArrayAsync(TestContext.Current.CancellationToken)).Length == 0;
        return !refused;
    }
}
