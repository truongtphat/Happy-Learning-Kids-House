using System.Net;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Uploads;
using DreamyLearn.Api.Tests.Integration;
using DreamyLearn.Api.Tests.Media.Pictures;
using DreamyLearn.Api.Tests.Packs;
using DreamyLearn.Api.Tests.Security;
using Microsoft.EntityFrameworkCore;
using ModelContextProtocol.Client;
using Npgsql;

namespace DreamyLearn.Api.Tests.Mcp.Design;

[Trait("Category", "Integration")]
[Collection("postgres")]
public sealed class PictureToolsTests(PostgresApiFactory factory) : IAsyncLifetime
{
    private readonly TempMediaRoot _root = new();
    private McpTestHost _host = null!;

    private static CancellationToken Token => TestContext.Current.CancellationToken;

    public async ValueTask InitializeAsync() => _host = await McpTestHost.StartAsync(factory, _root.Path);

    public async ValueTask DisposeAsync()
    {
        await _host.DisposeAsync();
        _root.Dispose();
    }

    [Fact]
    public async Task AnUploadIsFoundByItsMakerOnly()
    {
        var (makerId, tool) = await ContributorAsync();
        var (_, other) = await ContributorAsync();
        var name = $"Đèn lồng {UniqueText.Letters()}";

        var file = await _host.UploadAsync(tool, name: name);

        var asset = await FindAsync(file);
        Assert.Equal((makerId, name, "Drawn for DreamyLearn", "Test Painter", "Claude Code"), (asset.OwnerId, asset.Name, asset.Source, asset.DrawnWith, asset.MadeWith));
        Assert.Equal(new FileInfo(Path.Combine(_root.Path, asset.R2Key)).Length, asset.Bytes);
        var search = new { search = name.Replace("Đèn lồng", "den LONG", StringComparison.Ordinal) };
        var found = Assert.Single((await tool.AskAsync("find_pictures", search)).GetProperty("pictures").EnumerateArray());
        Assert.Equal((file, true), (found.GetProperty("file").GetString(), found.GetProperty("isOwn").GetBoolean()));
        Assert.Empty((await other.AskAsync("find_pictures", search)).GetProperty("pictures").EnumerateArray());
    }

    [Fact]
    public async Task TheListContinuesWhereItEnded()
    {
        var (_, tool) = await ContributorAsync();
        var first = await _host.UploadAsync(tool);
        var second = await _host.UploadAsync(tool);

        var all = await tool.AskAsync("find_pictures", new { onlyOwn = true });
        var older = await tool.AskAsync("find_pictures", new { onlyOwn = true, cursor = (await FindAsync(second)).Id });

        Assert.Equal([second, first], all.GetProperty("pictures").EnumerateArray().Select(picture => picture.GetProperty("file").GetString()));
        Assert.Equal([first], older.GetProperty("pictures").EnumerateArray().Select(picture => picture.GetProperty("file").GetString()));
    }

    [Fact]
    [Trait(Attack.Number, "D4")]
    public async Task AnAddressWorksOnceAlsoForManyAtTheSameTime()
    {
        var (makerId, tool) = await ContributorAsync();
        var address = await tool.AddressAsync();

        var answers = await Attack.AtOnceAsync(() => _host.SendAsync(address, PictureSamples.Figure()));

        Assert.Single(answers, HttpStatusCode.OK);
        Assert.Equal(Attack.CallsAtOnce - 1, answers.Count(answer => answer == HttpStatusCode.NotFound));
        Assert.Equal(1, await CountAsync(makerId));
    }

    [Fact]
    [Trait(Attack.Number, "D4")]
    public async Task APictureNeverChangesAfterItsUpload()
    {
        var (_, tool) = await ContributorAsync();
        var file = await _host.UploadAsync(tool);
        var path = Path.Combine(_root.Path, PictureFiles.KeyOf(file));
        var before = await File.ReadAllBytesAsync(path, Token);

        var again = await _host.UploadAsync(tool);

        Assert.NotEqual(file, again);
        Assert.Equal(before, await File.ReadAllBytesAsync(path, Token));
        await using var connection = new NpgsqlConnection(factory.McpConnectionString);
        await connection.OpenAsync(Token);
        await using var change = new NpgsqlCommand("UPDATE media_asset SET r2key = r2key", connection);
        Assert.Equal(PostgresErrorCodes.InsufficientPrivilege, (await Assert.ThrowsAsync<PostgresException>(() => change.ExecuteNonQueryAsync(Token))).SqlState);
    }

    [Fact]
    public async Task ALateOrGuessedAddressDoesNotWorkAndNoneIsLogged()
    {
        var (_, tool) = await ContributorAsync();
        var inTime = await tool.AddressAsync();
        var late = await tool.AddressAsync();
        _host.Clock.Now += UploadAddress.ValidFor - TimeSpan.FromSeconds(1);
        using var worked = await _host.SendAsync(inTime, PictureSamples.Figure());
        _host.Clock.Now += TimeSpan.FromSeconds(1);

        Assert.Equal(HttpStatusCode.OK, worked.StatusCode);
        Assert.Equal((HttpStatusCode.NotFound, "upload_address_not_valid"), await RefusedAsync(late));
        Assert.Equal((HttpStatusCode.NotFound, "upload_address_not_valid"), await RefusedAsync($"{UploadAddress.Folder}/{UploadAddress.CreateSecret()}"));
        Assert.Equal((HttpStatusCode.NotFound, "upload_address_not_valid"), await RefusedAsync($"{UploadAddress.Folder}/short"));
        foreach (var address in new[] { inTime, late })
        {
            var secret = address.Split('/')[^1];
            Assert.DoesNotContain(secret, _host.Logs.All, StringComparison.Ordinal);
            var stored = await ApiTestClient.QueryDatabaseAsync(factory, async db =>
                string.Join('\n', await db.Database.SqlQuery<string>($"SELECT picture_upload::text AS \"Value\" FROM picture_upload UNION ALL SELECT ai_call::text FROM ai_call").ToListAsync(Token)));
            Assert.DoesNotContain(secret, stored, StringComparison.Ordinal);
        }
    }

    [Fact]
    public async Task WhoeverLostAccessCannotUploadAnyMore()
    {
        var (makerId, tool) = await ContributorAsync();
        var address = await tool.AddressAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.StaffUsers.Where(staff => staff.Id == makerId)
            .ExecuteUpdateAsync(set => set.SetProperty(staff => staff.AccessState, AccessState.Paused), Token));
        var added = await AiAccessClient.AddGuestAsync(_host.Admin);
        await using var guest = await _host.OpenAsync("/mcp/guest", added.Key, "test");
        var ofGuest = await guest.AddressAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.GuestKeys.Where(key => key.StaffId == added.Id)
            .ExecuteUpdateAsync(set => set.SetProperty(key => key.EndedAt, _host.Clock.Now), Token));

        Assert.Equal(HttpStatusCode.NotFound, (await RefusedAsync(address)).Status);
        Assert.Equal(HttpStatusCode.NotFound, (await RefusedAsync(ofGuest)).Status);
        Assert.Equal(0, await CountAsync(makerId) + await CountAsync(added.Id));
    }

    [Fact]
    [Trait(Attack.Number, "E7")]
    public async Task AFileThatIsTooLargeOrNoPictureIsExplainedAndNotKept()
    {
        var (makerId, tool) = await ContributorAsync();
        var tooLarge = new byte[MediaRequestValidator.MaxImageBytes + 1];

        Assert.Equal((HttpStatusCode.RequestEntityTooLarge, "file_too_large"), await RefusedAsync(await tool.AddressAsync(), tooLarge));
        using var withoutLength = new HttpRequestMessage(HttpMethod.Put, await tool.AddressAsync());
        withoutLength.Content = new StreamContent(new MemoryStream(tooLarge));
        withoutLength.Headers.TransferEncodingChunked = true;
        using var client = _host.App.CreateClient();
        using var chunked = await client.SendAsync(withoutLength, Token);
        Assert.Equal(HttpStatusCode.RequestEntityTooLarge, chunked.StatusCode);
        Assert.Equal((HttpStatusCode.BadRequest, "unsupported_media"), await RefusedAsync(await tool.AddressAsync(), "<svg/>"u8.ToArray()));
        Assert.Equal((HttpStatusCode.BadRequest, "picture_too_many_points"), await RefusedAsync(await tool.AddressAsync(), PictureSamples.Blank(5000, 10)));
        Assert.Equal(0, await CountAsync(makerId));
        Assert.False(Directory.Exists(Path.Combine(_root.Path, "media")));
    }

    [Fact]
    [Trait(Attack.Number, "E8")]
    public async Task NobodyFillsTheDisk()
    {
        var (makerId, tool) = await ContributorAsync();
        var address = await tool.AddressAsync();
        await ApiTestClient.QueryDatabaseAsync(factory, db =>
        {
            var id = Guid.CreateVersion7();
            db.Add(new MediaAsset
            {
                Id = id,
                R2Key = PictureFiles.KeyOf($"{id}.webp"),
                Kind = MediaKind.Image,
                Bytes = PictureUploads.MaxWaitingBytes - 1,
                OwnerId = makerId,
                UploadedAt = _host.Clock.Now,
            });
            return db.SaveChangesAsync(Token);
        });

        Assert.Equal((HttpStatusCode.BadRequest, "too_many_waiting_uploads"), await RefusedAsync(address));
        await ApiTestClient.QueryDatabaseAsync(factory, db => db.MediaAssets.Where(asset => asset.OwnerId == makerId)
            .ExecuteUpdateAsync(set => set.SetProperty(asset => asset.Bytes, PictureUploads.MaxWaitingBytes), Token));
        Assert.Equal("too_many_waiting_uploads", await tool.CodeAsync("start_picture_upload", PictureClient.Request()));
    }

    [Fact]
    public async Task OldAddressesAreDeleted()
    {
        var (makerId, tool) = await ContributorAsync();
        await tool.AddressAsync();

        await ApiTestClient.QueryDatabaseAsync(factory, db => PictureUploads.DeleteOldAddressesAsync(db, _host.Clock.Now, Token));
        Assert.True(await ApiTestClient.QueryDatabaseAsync(factory, db => db.PictureUploads.AnyAsync(upload => upload.StaffId == makerId, Token)));
        await ApiTestClient.QueryDatabaseAsync(factory, db => PictureUploads.DeleteOldAddressesAsync(db, _host.Clock.Now + TimeSpan.FromHours(1), Token));
        Assert.False(await ApiTestClient.QueryDatabaseAsync(factory, db => db.PictureUploads.AnyAsync(upload => upload.StaffId == makerId, Token)));
    }

    [Theory]
    [InlineData("", "own", "painter")]
    [InlineData("Boat", " ", "painter")]
    [InlineData("Boat", "own\u202E", "painter")]
    [InlineData("Boat", "own", "")]
    public async Task NameSourceAndToolAreNeeded(string name, string source, string drawnWith)
    {
        var (_, tool) = await ContributorAsync();

        Assert.Equal("invalid_picture_text", await tool.CodeAsync("start_picture_upload", new { name, use = "Lesson", source, tool = drawnWith }));
        Assert.Equal("invalid_arguments", await tool.CodeAsync("start_picture_upload", new { name = "Boat", use = "Poster", source = "own", tool = "x" }));
    }

    private async Task<(Guid Id, McpClient Tool)> ContributorAsync()
    {
        var (id, studio, tool) = await _host.ConnectAsync(StaffRole.Contributor, areas: AiAreas.Pictures);
        studio.Dispose();
        return (id, tool);
    }

    private async Task<(HttpStatusCode Status, string Code)> RefusedAsync(string address, byte[]? file = null)
    {
        using var response = await _host.SendAsync(address, file ?? PictureSamples.Figure());
        return (response.StatusCode, Assert.Single(await ApiTestClient.ErrorCodesAsync(response)));
    }

    private Task<MediaAsset> FindAsync(string file) => ApiTestClient.QueryDatabaseAsync(factory, db =>
        db.MediaAssets.AsNoTracking().SingleAsync(asset => asset.R2Key == PictureFiles.KeyOf(file), Token));

    private Task<int> CountAsync(Guid makerId) => ApiTestClient.QueryDatabaseAsync(factory, db => db.MediaAssets.CountAsync(asset => asset.OwnerId == makerId, Token));
}
