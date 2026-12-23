using System.Net;
using System.Net.Http.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Security;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class StaffRightsTests(PostgresApiFactory factory)
{
    [Fact]
    [Trait(Attack.Number, "C4")]
    public async Task AnOldTokenHasNoMoreRightsThanTheRoleInTheDatabase()
    {
        using var root = new TempMediaRoot();
        using var app = factory.WithWebHostBuilder(builder => builder.UseSetting("Media:LocalRoot", root.Path));
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Admin);
        using var client = await StaffTestAccounts.SignInAsync(app, staff);
        await SetRoleAsync(staff.Id, StaffRole.Reviewer);
        var before = await Attack.SnapshotAsync(app, root.Path);

        var answers = await Attack.AtOnceAsync(() => client.PostAsJsonAsync(
            "/staff/voices",
            new { locale = "en", name = "Not allowed", provider = "test", kind = "ai" },
            TestContext.Current.CancellationToken));

        Assert.All(answers, answer => Assert.Equal(HttpStatusCode.Forbidden, answer));
        Assert.Equal(before, await Attack.SnapshotAsync(app, root.Path));
    }

    [Fact]
    public async Task ANewRoleWorksAtOnceWithTheOldToken()
    {
        var staff = await StaffTestAccounts.SeedAsync(factory, StaffRole.Author);
        using var client = await StaffTestAccounts.SignInAsync(factory, staff);
        await SetRoleAsync(staff.Id, StaffRole.Reviewer);

        var me = await client.GetFromJsonAsync<StaffMeResponse>("/staff/me", TestContext.Current.CancellationToken);

        Assert.Equal("reviewer", me?.Role);
    }

    private Task<int> SetRoleAsync(Guid staffId, StaffRole role) =>
        ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers
            .Where(staff => staff.Id == staffId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(staff => staff.Role, role), TestContext.Current.CancellationToken));
}
