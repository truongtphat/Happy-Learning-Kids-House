using DreamyLearn.Api.Data;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

// For a lost phone without recovery codes. Only on the server: over the internet it would be the way around the second step.
public static class ResetSecondStepCommand
{
    public const string Name = "reset-second-step";

    public static async Task<int> RunAsync(IServiceProvider services, string email)
    {
        await using var scope = services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<DreamyLearnDbContext>();
        var normalizedEmail = AuthRequestValidator.NormalizeEmail(email);
        var staffId = await db.StaffUsers.Where(staff => staff.Email == normalizedEmail).Select(staff => (Guid?)staff.Id).FirstOrDefaultAsync();
        if (staffId is not { } id)
        {
            Console.Error.WriteLine("No staff account has that email.");
            return 1;
        }

        var now = DateTimeOffset.UtcNow;
        await using var transaction = await db.Database.BeginTransactionAsync();
        await AiAccessLock.TakeToEndAccessAsync(db, CancellationToken.None);
        var staff = await StaffAccountLock.TakeAsync(db, id, CancellationToken.None);
        await scope.ServiceProvider.GetRequiredService<SecondStepStore>().RemoveAsync(id, CancellationToken.None);
        SecurityLog.Add(db, SecurityEvents.SecondStepReset, now, id);
        await scope.ServiceProvider.GetRequiredService<StaffSessions>().EndAllAsync(staff!, now, CancellationToken.None);
        await transaction.CommitAsync();

        Console.WriteLine("The second step is removed and all sessions are ended. Sign in and set it up again at once.");
        return 0;
    }
}
