using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Import;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Languages;
using DreamyLearn.Api.Tests.Packs;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace DreamyLearn.Api.Tests.Import;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class ArtCornerImporterTests(PostgresApiFactory factory)
{
    private static readonly string _directory = Path.Combine(RepositoryFolder.Root(), "content", "art-corner");

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    [Fact]
    public async Task FillsAnEmptyArtCornerOnceAndLeavesTheStudiosChangesAlone()
    {
        await ArtCornerTables.EmptyAsync(factory.Services);
        using var root = new TempMediaRoot();
        var shipped = ArtCornerJson.Read<ArtCornerFile>(await File.ReadAllTextAsync(Path.Combine(_directory, "art-corner.json"), Token));

        Assert.Equal(shipped.Pictures.Count, await ImportAsync(root));

        var published = ArtCornerJson.Read<ArtCornerFile>(await File.ReadAllTextAsync(Path.Combine(root.Path, "packs", "art-corner", "art-corner.json"), Token));
        Assert.Equal(shipped.Pictures.Select(picture => picture.Name), published.Pictures.Select(picture => picture.Name));
        Assert.Equal(shipped.Boxes.SelectMany(box => box.Colors), published.Boxes.SelectMany(box => box.Colors));
        Assert.Equal(shipped.Sizes, published.Sizes);

        await ChangeAsync(db => db.ColoringPages.ExecuteDeleteAsync(Token));
        Assert.Equal(0, await ImportAsync(root));
        await ChangeAsync(async db => Assert.False(await db.ColoringPages.AnyAsync(Token)));

        // Other tests count the pictures in the shared database.
        await ChangeAsync(db => db.MediaAssets.Where(asset => asset.R2Key.StartsWith("media/image/coloring-")).ExecuteDeleteAsync(Token));
    }

    private async Task<int> ImportAsync(TempMediaRoot root)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var storage = new DreamyLearn.Api.Features.Media.LocalMediaStorage(root.Path);
        return await ArtCornerImporter.ImportAsync(db, storage, new ArtCornerPublisher(db, storage), _directory, Token);
    }

    private async Task ChangeAsync(Func<DreamyLearnDbContext, Task> change)
    {
        using var scope = factory.Services.CreateScope();
        await change(scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>());
    }
}
