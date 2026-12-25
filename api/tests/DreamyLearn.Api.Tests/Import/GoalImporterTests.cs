using System.Net.Http.Json;
using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Curriculum;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Languages;
using DreamyLearn.Api.Tests.StaffAuth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Import;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class GoalImporterTests(PostgresApiFactory factory)
{
    private const string Code = "GDPT-M1-ADD-10";

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task GoalsGetTheirNamesOnceAndTheStudioListsThem()
    {
        await ImportAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.CurriculumTags
            .Where(tag => tag.Code == Code)
            .ExecuteUpdateAsync(change => change.SetProperty(tag => tag.DescriptionJson, "{}"), Token));
        var count = await ImportAsync();

        using var author = await StaffTestAccounts.SignInAsync(factory, await StaffTestAccounts.SeedAsync(factory, StaffRole.Author));
        var goals = await author.GetFromJsonAsync<List<GoalResponse>>("/staff/goals", Token);
        var goal = Assert.Single(goals!, found => found.Code == Code);
        Assert.Equal(("math", "Addition within 10", "Phép cộng trong phạm vi 10"), (goal.Subject, goal.Name!.En, goal.Name.Vi));
        Assert.True(goals!.Count(found => found.Name is not null) >= count);
    }

    private Task<int> ImportAsync() => ApiTestClient.QueryDatabaseAsync(factory, (DreamyLearnDbContext db) =>
        GoalImporter.ImportAsync(db, Path.Combine(RepositoryFolder.Root(), "content", "goals.json"), Token));
}
