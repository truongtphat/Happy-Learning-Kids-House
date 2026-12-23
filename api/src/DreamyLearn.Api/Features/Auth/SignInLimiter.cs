using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Hardening;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using System.Globalization;

namespace DreamyLearn.Api.Features.Auth;

// Slows down password guessing per account, whatever address it comes from. In memory: the API runs as one process.
public sealed class SignInLimiter
{
    private const int FreeMisses = 5;
    private const int SweepAt = 10_000;
    private const string TooManyTriesCode = "too_many_tries";

    private static readonly TimeSpan _firstWait = TimeSpan.FromMinutes(1);
    private static readonly TimeSpan _longestWait = TimeSpan.FromMinutes(15);
    private static readonly TimeSpan _forgetAfter = TimeSpan.FromHours(1);

    private readonly Lock _lock = new();
    private readonly Dictionary<string, Misses> _misses = new(StringComparer.Ordinal);

    // A device that already holds a session of this account counts on its own, so nobody can lock the owner out.
    public static async Task<string> KeyAsync(
        DreamyLearnDbContext db,
        AccountKind accountKind,
        string email,
        string? refreshTokenHash,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        if (refreshTokenHash is not null)
        {
            var session = await RefreshRotation.FindAsync(db, refreshTokenHash, accountKind, cancellationToken);
            if (session is { RevokedAt: null } && now < session.ExpiresAt
                && await OwnsEmailAsync(db, accountKind, session.ParentId, email, cancellationToken))
            {
                return $"{accountKind}:session:{session.FamilyId}";
            }
        }

        return $"{accountKind}:email:{email}";
    }

    // Counts the try as a miss before the password is checked, so many calls at once cannot slip through; Succeeded takes it back.
    public TimeSpan? WaitBeforeTry(string key, DateTimeOffset now)
    {
        lock (_lock)
        {
            var known = _misses.GetValueOrDefault(key);
            if (known is { Count: >= FreeMisses } && now < known.BlockedUntil)
            {
                return known.BlockedUntil - now;
            }

            var count = known is null || now - known.LastTry > _forgetAfter ? 1 : known.Count + 1;
            ForgetOldMisses(now);
            _misses[key] = new Misses(count, now, now + WaitAfter(count));
            return null;
        }
    }

    public void Succeeded(string key)
    {
        lock (_lock)
        {
            _misses.Remove(key);
        }
    }

    public static ProblemHttpResult TooManyTries(HttpResponse response, TimeSpan wait)
    {
        response.Headers.RetryAfter = Math.Ceiling(wait.TotalSeconds).ToString(CultureInfo.InvariantCulture);
        return ApiProblem.Create(StatusCodes.Status429TooManyRequests, "Too many tries.", TooManyTriesCode);
    }

    private static TimeSpan WaitAfter(int misses)
    {
        if (misses < FreeMisses)
        {
            return TimeSpan.Zero;
        }

        var wait = _firstWait * Math.Pow(2, Math.Min(misses - FreeMisses, 10));
        return wait < _longestWait ? wait : _longestWait;
    }

    private static Task<bool> OwnsEmailAsync(
        DreamyLearnDbContext db,
        AccountKind accountKind,
        Guid accountId,
        string email,
        CancellationToken cancellationToken) =>
        accountKind == AccountKind.Staff
            ? db.StaffUsers.AnyAsync(staff => staff.Id == accountId && staff.Email == email, cancellationToken)
            : db.ParentAccounts.AnyAsync(parent => parent.Id == accountId && parent.Email == email, cancellationToken);

    // Made-up emails must not fill the memory.
    private void ForgetOldMisses(DateTimeOffset now)
    {
        if (_misses.Count < SweepAt || _misses.Count % (SweepAt / 10) != 0)
        {
            return;
        }

        foreach (var key in _misses.Where(entry => now - entry.Value.LastTry > _forgetAfter).Select(entry => entry.Key).ToList())
        {
            _misses.Remove(key);
        }
    }

    private sealed record Misses(int Count, DateTimeOffset LastTry, DateTimeOffset BlockedUntil);
}
