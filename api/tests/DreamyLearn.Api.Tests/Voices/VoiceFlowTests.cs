using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Voices;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Voices;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class VoiceFlowTests(PostgresApiFactory factory)
{
    private const string VoicesPath = "/staff/voices";

    [Fact]
    public async Task AdminCreatesListsUpdatesAndSoftDeletesVoice()
    {
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(factory, admin);
        var name = $"Flow {Guid.NewGuid():N}";
        var ct = TestContext.Current.CancellationToken;

        using var created = await client.PostAsJsonAsync(VoicesPath, Body(name, "en", "human"), ct);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var voice = await ApiTestClient.ReadAsync<VoiceResponse>(created);

        using var listed = await client.GetAsync(VoicesPath, ct);
        var voices = await ApiTestClient.ReadAsync<List<VoiceResponse>>(listed);
        Assert.Contains(voices, candidate => candidate.Id == voice.Id && candidate.Active);

        using var updated = await client.PutAsJsonAsync($"{VoicesPath}/{voice.Id}", Body(name + " v2", "en", "tts", "provider-1"), ct);
        Assert.Equal(HttpStatusCode.OK, updated.StatusCode);

        using var deleted = await client.DeleteAsync($"{VoicesPath}/{voice.Id}", ct);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);

        var row = await QueryVoiceAsync(voice.Id, ct);
        Assert.NotNull(row);
        Assert.False(row.Active);
    }

    [Fact]
    public async Task DuplicateLocaleAndNameIsConflict()
    {
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(factory, admin);
        var name = $"Dup {Guid.NewGuid():N}";
        var ct = TestContext.Current.CancellationToken;

        using var first = await client.PostAsJsonAsync(VoicesPath, Body(name, "vi", "human"), ct);
        Assert.Equal(HttpStatusCode.Created, first.StatusCode);

        using var second = await client.PostAsJsonAsync(VoicesPath, Body(name, "vi", "human"), ct);
        Assert.Equal(HttpStatusCode.Conflict, second.StatusCode);
        Assert.Contains("voice_exists", await ApiTestClient.ErrorCodesAsync(second));
    }

    [Fact]
    public async Task UnknownVoiceIsNotFound()
    {
        var admin = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(factory, admin);
        var ct = TestContext.Current.CancellationToken;

        using var response = await client.PutAsJsonAsync($"{VoicesPath}/{Guid.NewGuid()}", Body("Ghost", "en", "human"), ct);

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("not_found", await ApiTestClient.ErrorCodesAsync(response));
    }

    private static object Body(string name, string locale, string kind, string? ttsProviderVoice = null) => new
    {
        name,
        locale,
        kind,
        ttsProviderVoice,
        accent = (string?)null,
        sampleUrl = (string?)null,
    };

    private async Task<Voice?> QueryVoiceAsync(Guid id, CancellationToken cancellationToken)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        return await db.Voices.AsNoTracking().FirstOrDefaultAsync(voice => voice.Id == id, cancellationToken);
    }
}
