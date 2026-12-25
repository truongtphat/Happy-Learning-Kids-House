using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Mcp.Usage;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Uploads;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Auth;

// Sessions that ended by themselves are of no use; without this the table grows for good.
public sealed partial class ExpiredSessionCleanup(IServiceScopeFactory scopes, ILogger<ExpiredSessionCleanup> logger) : BackgroundService
{
    private const int BatchSize = 5_000;

    private static readonly TimeSpan _firstRunAfter = TimeSpan.FromMinutes(5);
    private static readonly TimeSpan _pause = TimeSpan.FromDays(1);
    private static readonly TimeSpan _keepAfterExpiry = TimeSpan.FromDays(1);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await Task.Delay(_firstRunAfter, stoppingToken);
        using var timer = new PeriodicTimer(_pause);
        do
        {
            await RunOnceAsync(stoppingToken);
        }
        while (await timer.WaitForNextTickAsync(stoppingToken));
    }

    // Used but not yet expired tokens stay: they show that a session was copied.
    public static async Task<int> DeleteExpiredAsync(DreamyLearnDbContext db, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var limit = now - _keepAfterExpiry;
        var total = 0;
        int deleted;
        do
        {
            deleted = await db.RefreshTokens
                .Where(token => token.ExpiresAt < limit)
                .OrderBy(token => token.Id)
                .Take(BatchSize)
                .ExecuteDeleteAsync(cancellationToken);
            total += deleted;
        }
        while (deleted == BatchSize);

        return total;
    }

    private async Task RunOnceAsync(CancellationToken cancellationToken)
    {
        try
        {
            await using var scope = scopes.CreateAsyncScope();
            var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
            var deleted = await DeleteExpiredAsync(db, DateTimeOffset.UtcNow, cancellationToken);
            LogDeleted(deleted);
            await db.KnownComputers.Where(computer => computer.ExpiresAt < DateTimeOffset.UtcNow).ExecuteDeleteAsync(cancellationToken);
            await AiSignInCleanup.DeleteOldAsync(db, DateTimeOffset.UtcNow, cancellationToken);
            await UsageCleanup.DeleteOldAsync(db, DateTimeOffset.UtcNow, cancellationToken);
            var deletedRequests = await AiAccessCleanup.DeleteOldAsync(db, DateTimeOffset.UtcNow, cancellationToken);
            LogDeletedRequests(deletedRequests);
            var storage = scope.ServiceProvider.GetRequiredService<IMediaStorage>();
            var deletedUploads = await WaitingUploads.DeleteUnusedAsync(db, storage, DateTimeOffset.UtcNow, cancellationToken);
            LogDeletedUploads(deletedUploads);
            await PictureUploads.DeleteOldAddressesAsync(db, DateTimeOffset.UtcNow, cancellationToken);
        }
        catch (Exception exception) when (exception is not OperationCanceledException)
        {
            // The next day tries again; a failed cleanup must not stop the server.
            LogFailed(exception);
        }
    }

    [LoggerMessage(Level = LogLevel.Information, Message = "Deleted {Count} expired sessions")]
    private partial void LogDeleted(int count);

    [LoggerMessage(Level = LogLevel.Information, Message = "Deleted {Count} old access requests")]
    private partial void LogDeletedRequests(int count);

    [LoggerMessage(Level = LogLevel.Information, Message = "Deleted {Count} unused uploads")]
    private partial void LogDeletedUploads(int count);

    [LoggerMessage(Level = LogLevel.Error, Message = "The daily cleanup failed")]
    private partial void LogFailed(Exception exception);
}
