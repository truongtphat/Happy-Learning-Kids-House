using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Auth;
using Microsoft.EntityFrameworkCore;
using Entity = DreamyLearn.Api.Data.Entities.SecondStep;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

// Reads and changes the second step of one account. Changes need the account locked (StaffAccountLock).
public sealed class SecondStepStore(DreamyLearnDbContext db, SecretBox box, TokenService tokens)
{
    private const string CookieName = "dl_staff_known";

    private static readonly TimeSpan _rememberFor = TimeSpan.FromDays(30);

    public Task<bool> IsSetUpAsync(Guid staffId, CancellationToken cancellationToken) =>
        db.SecondSteps.AnyAsync(step => step.StaffId == staffId && step.Secret != null, cancellationToken);

    public async Task<bool> IsKnownComputerAsync(Guid staffId, HttpRequest request, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var cookie = request.Cookies[CookieName];
        if (string.IsNullOrEmpty(cookie))
        {
            return false;
        }

        var hash = tokens.HashRefreshToken(cookie);
        return await db.KnownComputers.AnyAsync(
            computer => computer.Hash == hash && computer.StaffId == staffId && computer.ExpiresAt > now,
            cancellationToken);
    }

    public void Remember(Guid staffId, HttpResponse response, DateTimeOffset now)
    {
        var issued = tokens.CreateRefreshToken();
        var expiresAt = now + _rememberFor;
        db.KnownComputers.Add(new KnownComputer { Hash = issued.Hash, StaffId = staffId, ExpiresAt = expiresAt });
        response.Cookies.Append(CookieName, issued.Token, StaffSessions.CookieOptions(expiresAt));
    }

    // A code from the app or a recovery code. Either works once.
    public async Task<bool> UseCodeAsync(Guid staffId, string? typed, DateTimeOffset now, CancellationToken cancellationToken)
    {
        if (RecoveryCodes.HashOf(typed) is { } hash)
        {
            return await db.RecoveryCodes
                .Where(code => code.Hash == hash && code.StaffId == staffId)
                .ExecuteDeleteAsync(cancellationToken) == 1;
        }

        var stored = await db.SecondSteps.FirstOrDefaultAsync(step => step.StaffId == staffId, cancellationToken);
        if (stored?.Secret is null || Totp.FindStep(box.Open(stored.Secret, staffId), typed, now, stored.LastUsedStep) is not { } used)
        {
            return false;
        }

        stored.LastUsedStep = used;
        return true;
    }

    public async Task<byte[]> StartSetupAsync(Guid staffId, CancellationToken cancellationToken)
    {
        var secret = Totp.CreateSecret();
        var stored = await db.SecondSteps.FirstOrDefaultAsync(step => step.StaffId == staffId, cancellationToken);
        if (stored is null)
        {
            stored = new Entity { StaffId = staffId };
            db.SecondSteps.Add(stored);
        }

        stored.PendingSecret = box.Seal(secret, staffId);
        return secret;
    }

    // Returns the new recovery codes, or null when the code is wrong.
    public async Task<IReadOnlyList<string>?> FinishSetupAsync(Guid staffId, string? typed, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var stored = await db.SecondSteps.FirstOrDefaultAsync(step => step.StaffId == staffId, cancellationToken);
        if (stored?.PendingSecret is null
            || Totp.FindStep(box.Open(stored.PendingSecret, staffId), typed, now, lastUsedStep: 0) is not { } used)
        {
            return null;
        }

        stored.Secret = stored.PendingSecret;
        stored.PendingSecret = null;
        stored.LastUsedStep = used;

        await db.RecoveryCodes.Where(code => code.StaffId == staffId).ExecuteDeleteAsync(cancellationToken);
        var codes = Enumerable.Range(0, RecoveryCodes.Count).Select(_ => RecoveryCodes.Create()).ToList();
        db.RecoveryCodes.AddRange(codes.Select(code => new RecoveryCode { Hash = RecoveryCodes.HashOf(code)!, StaffId = staffId }));
        return codes;
    }

    public async Task RemoveAsync(Guid staffId, CancellationToken cancellationToken)
    {
        await db.SecondSteps.Where(step => step.StaffId == staffId).ExecuteDeleteAsync(cancellationToken);
        await db.RecoveryCodes.Where(code => code.StaffId == staffId).ExecuteDeleteAsync(cancellationToken);
    }
}
