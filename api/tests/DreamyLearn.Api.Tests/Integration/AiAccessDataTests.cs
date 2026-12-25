using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Tests.Integration;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class AiAccessDataTests(PostgresApiFactory factory)
{
    [Theory]
    [InlineData(StaffRole.Guest, null, null, AccessState.Approved, true)]
    [InlineData(StaffRole.Guest, "guest", null, AccessState.Approved, false)]
    [InlineData(StaffRole.Guest, null, "hash", AccessState.Approved, false)]
    [InlineData(StaffRole.Guest, null, null, null, false)]
    [InlineData(StaffRole.Contributor, "person", "hash", AccessState.Waiting, true)]
    [InlineData(StaffRole.Contributor, "person", "hash", null, false)]
    [InlineData(StaffRole.Contributor, null, "hash", AccessState.Approved, false)]
    [InlineData(StaffRole.Contributor, "person", null, AccessState.Approved, false)]
    [InlineData(StaffRole.Admin, null, "hash", null, false)]
    public async Task TheDatabaseRefusesAccountsThatCannotExist(
        StaffRole role,
        string? email,
        string? passwordHash,
        AccessState? state,
        bool isAllowed)
    {
        var person = Person(role, state);
        person.Email = email is null ? null : $"{email}-{person.Id}@example.com";
        person.PasswordHash = passwordHash;

        var isSaved = await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            db.StaffUsers.Add(person);
            try
            {
                await db.SaveChangesAsync(TestContext.Current.CancellationToken);
                return true;
            }
            catch (DbUpdateException)
            {
                return false;
            }
        });

        Assert.Equal(isAllowed, isSaved);
    }

    [Fact]
    public async Task AccessFollowsTheSwitchAndTheStateAtEveryCall()
    {
        var person = Person(StaffRole.Guest, AccessState.Approved);
        person.Areas = [AiAreas.Scenes];

        await ApiTestClient.QueryDatabaseAsync(factory, async db =>
        {
            var cancellationToken = TestContext.Current.CancellationToken;
            var check = new AiAccessCheck(db);
            // Rolled back at the end, so other tests keep their settings.
            await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
            await db.AiSettings.ExecuteDeleteAsync(cancellationToken);
            db.StaffUsers.Add(person);
            await db.SaveChangesAsync(cancellationToken);
            Assert.Empty(await check.AreasOfAsync(person.Id, cancellationToken));

            db.AiSettings.Add(new AiSettings { AccessOn = true });
            await db.SaveChangesAsync(cancellationToken);
            Assert.Equal([AiAreas.Scenes], await check.AreasOfAsync(person.Id, cancellationToken));
            Assert.Empty(await check.AreasOfAsync(Guid.NewGuid(), cancellationToken));

            person.AccessState = AccessState.Paused;
            await db.SaveChangesAsync(cancellationToken);
            Assert.Empty(await check.AreasOfAsync(person.Id, cancellationToken));
            return true;
        });
    }

    private static StaffUser Person(StaffRole role, AccessState? state) => new()
    {
        Id = Guid.NewGuid(),
        Email = null,
        PasswordHash = null,
        Role = role,
        AccessState = state,
    };
}
