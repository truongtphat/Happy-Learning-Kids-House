using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Media.Pictures;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Media.Uploads;

/// <param name="Source">Where it comes from, for example "drawn for DreamyLearn".</param>
/// <param name="DrawnWith">The program or AI that drew it.</param>
/// <param name="MadeWith">The AI tool of the connection.</param>
public sealed record NewPicture(string Name, PictureUse Use, string Source, string DrawnWith, string MadeWith);

public sealed record UploadResult(MediaAsset? Asset, string? Error = null);

public sealed class PictureUploads(DreamyLearnDbContext db, IMediaStorage storage, PictureCleaner cleaner, AiAccessCheck access, TimeProvider clock)
{
    public const string AddressNotValid = "upload_address_not_valid";
    public const string TooManyWaiting = "too_many_waiting_uploads";

    public const long MaxWaitingBytes = 50 * 1024 * 1024;
    public const long MaxWaitingBytesOfAdmin = 10 * MaxWaitingBytes;

    private const string WebP = "image/webp";

    /// <returns>The secret for the address, or null when the person has too much waiting.</returns>
    public async Task<string?> StartAsync(Guid staffId, NewPicture picture, CancellationToken cancellationToken)
    {
        if (!await HasRoomAsync(staffId, 0, cancellationToken))
        {
            return null;
        }

        var secret = UploadAddress.CreateSecret();
        var now = clock.GetUtcNow();
        db.PictureUploads.Add(new PictureUpload
        {
            Id = Guid.CreateVersion7(now),
            Hash = UploadAddress.HashOf(secret)!,
            StaffId = staffId,
            Name = picture.Name,
            Use = picture.Use,
            Source = picture.Source,
            DrawnWith = picture.DrawnWith,
            MadeWith = picture.MadeWith,
            ExpiresAt = now + UploadAddress.ValidFor,
        });
        await db.SaveChangesAsync(cancellationToken);
        return secret;
    }

    /// <summary>Uses the address up, whatever happens to the file. Null for every reason, so nobody learns which addresses exist.</summary>
    public async Task<PictureUpload?> TakeAsync(string secret, CancellationToken cancellationToken)
    {
        if (UploadAddress.HashOf(secret) is not { } hash)
        {
            return null;
        }

        var now = clock.GetUtcNow();
        var taken = await db.PictureUploads
            .Where(upload => upload.Hash == hash && upload.UsedAt == null && upload.ExpiresAt > now)
            .ExecuteUpdateAsync(setters => setters.SetProperty(upload => upload.UsedAt, (DateTimeOffset?)now), cancellationToken);
        if (taken == 0)
        {
            return null;
        }

        var upload = await db.PictureUploads.AsNoTracking().SingleAsync(found => found.Hash == hash, cancellationToken);
        return await StillHasAccessAsync(upload.StaffId, now, cancellationToken) ? upload : null;
    }

    public async Task<UploadResult> SaveAsync(PictureUpload upload, byte[] file, CancellationToken cancellationToken)
    {
        var picture = await cleaner.CleanAsync(file, upload.Use, cancellationToken);
        if (picture.WebP is not { } content)
        {
            return new UploadResult(null, picture.Error);
        }

        // Uploads of one person at the same moment are counted one after the other.
        await using var transaction = await db.Database.BeginTransactionAsync(cancellationToken);
        await AiAccessLock.TakeToSaveAsync(db, cancellationToken);
        if (!await StillHasAccessAsync(upload.StaffId, clock.GetUtcNow(), cancellationToken))
        {
            return new UploadResult(null, AddressNotValid);
        }

        await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock(hashtextextended({upload.StaffId.ToString()}, 2))", cancellationToken);
        if (!await HasRoomAsync(upload.StaffId, content.Length, cancellationToken))
        {
            return new UploadResult(null, TooManyWaiting);
        }

        // Always a new file: what was reviewed once never changes.
        var id = Guid.CreateVersion7();
        var asset = new MediaAsset
        {
            Id = id,
            R2Key = PictureFiles.KeyOf($"{id:D}.webp"),
            Name = upload.Name,
            Kind = MediaKind.Image,
            Bytes = content.Length,
            OwnerId = upload.StaffId,
            UploadedAt = clock.GetUtcNow(),
            MadeWith = upload.MadeWith,
            Source = upload.Source,
            DrawnWith = upload.DrawnWith,
        };
        using var stream = new MemoryStream(content, writable: false);
        await storage.SaveAsync(asset.R2Key, stream, WebP, cancellationToken);
        try
        {
            db.MediaAssets.Add(asset);
            await db.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await storage.DeleteAsync(asset.R2Key, CancellationToken.None);
            throw;
        }

        return new UploadResult(asset);
    }

    public static Task<int> DeleteOldAddressesAsync(DreamyLearnDbContext db, DateTimeOffset now, CancellationToken cancellationToken) =>
        db.PictureUploads.Where(upload => upload.ExpiresAt < now).ExecuteDeleteAsync(cancellationToken);

    private async Task<bool> HasRoomAsync(Guid staffId, long more, CancellationToken cancellationToken)
    {
        var waiting = await db.MediaAssets.Where(asset => asset.OwnerId == staffId).SumAsync(asset => asset.Bytes, cancellationToken);
        if (waiting + more < MaxWaitingBytes)
        {
            return true;
        }

        var role = await db.StaffUsers.Where(staff => staff.Id == staffId).Select(staff => staff.Role).SingleAsync(cancellationToken);
        return role == StaffRole.Admin && waiting + more < MaxWaitingBytesOfAdmin;
    }

    // Access may have ended since the address was given; a guest's key is not checked on this way.
    private async Task<bool> StillHasAccessAsync(Guid staffId, DateTimeOffset now, CancellationToken cancellationToken)
    {
        if ((await access.AreasOfAsync(staffId, cancellationToken)).Count == 0)
        {
            return false;
        }

        var keys = await db.GuestKeys.AsNoTracking().Where(key => key.StaffId == staffId).ToListAsync(cancellationToken);
        return keys.Count == 0 || keys.Any(key => GuestKeyRules.IsUsable(key, now));
    }
}
