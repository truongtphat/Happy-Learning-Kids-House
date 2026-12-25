using DreamyLearn.Api.Data;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.AiAccess;

/// <summary>
/// Makes "off" mean off, also for calls that are running. Each call that saves holds a shared lock from its last look at
/// the rights until it has saved; whoever takes rights away waits for those calls, so nothing is saved afterwards.
/// </summary>
public static class AiAccessLock
{
    // PostgreSQL's own locks need no rights to a table, which the login of the AI tools does not have.
    private const int Name = 16;
    private const int Part = 1;

    /// <summary>For taking rights away. Needs an open transaction, and comes before any lock on a row; otherwise the two could wait for each other.</summary>
    public static Task TakeToEndAccessAsync(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock({Name}, {Part})", cancellationToken);

    /// <summary>For saving inside an open transaction. Look at the rights again after it.</summary>
    public static Task TakeToSaveAsync(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        db.Database.ExecuteSqlAsync($"SELECT pg_advisory_xact_lock_shared({Name}, {Part})", cancellationToken);

    /// <summary>The same for work that has transactions of its own. Dispose it when the work is saved.</summary>
    public static async Task<IAsyncDisposable> HoldToSaveAsync(DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        // The lock belongs to the connection, so it must stay the same one.
        await db.Database.OpenConnectionAsync(cancellationToken);
        var held = new Held(db);
        try
        {
            await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_lock_shared({Name}, {Part})", cancellationToken);
            held.IsLocked = true;
            return held;
        }
        catch
        {
            await held.DisposeAsync();
            throw;
        }
    }

    private sealed class Held(DreamyLearnDbContext db) : IAsyncDisposable
    {
        public bool IsLocked { get; set; }

        public async ValueTask DisposeAsync()
        {
            try
            {
                if (IsLocked)
                {
                    await db.Database.ExecuteSqlAsync($"SELECT pg_advisory_unlock_shared({Name}, {Part})", CancellationToken.None);
                }
            }
            finally
            {
                await db.Database.CloseConnectionAsync();
            }
        }
    }
}
