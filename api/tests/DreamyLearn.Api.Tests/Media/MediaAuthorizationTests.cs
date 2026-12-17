using System.Net;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.StaffAuth;

namespace DreamyLearn.Api.Tests.Media;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class MediaAuthorizationTests(PostgresApiFactory factory)
{
    private const string MediaPath = "/staff/media";
    private static readonly HttpStatusCode[] _refusedStatuses = [HttpStatusCode.Unauthorized, HttpStatusCode.Forbidden];

    [Fact]
    public async Task ReviewerCannotUpload()
    {
        var reviewer = await StaffTestAccounts.SeedAsync(factory, StaffRole.Reviewer);
        using var client = await StaffTestAccounts.SignInAsync(factory, reviewer);

        using var response = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("image", MediaTestFiles.Png()),
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
    }

    [Fact]
    public async Task AnonymousUploadIsUnauthorized()
    {
        using var client = ApiTestClient.CreateAnonymousClient(factory);

        using var response = await client.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("image", MediaTestFiles.Png()),
            TestContext.Current.CancellationToken);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task ParentTokenCannotUpload()
    {
        using var parent = await ApiTestClient.RegisterAsync(factory, ApiTestClient.NewEmail());

        using var response = await parent.PostAsync(
            MediaPath,
            MediaTestFiles.Upload("image", MediaTestFiles.Png()),
            TestContext.Current.CancellationToken);

        Assert.Contains(response.StatusCode, _refusedStatuses);
    }
}
