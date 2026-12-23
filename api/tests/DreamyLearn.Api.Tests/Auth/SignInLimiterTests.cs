using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Tests.Auth;

public sealed class SignInLimiterTests
{
    private const string Key = "Parent:email:a@example.com";
    private static readonly DateTimeOffset _start = new(2026, 12, 23, 10, 0, 0, TimeSpan.Zero);

    [Fact]
    public void FiveMissesAreFreeThenEachWaitDoublesUpToFifteenMinutes()
    {
        var limiter = new SignInLimiter();
        for (var miss = 0; miss < 5; miss++)
        {
            Assert.Null(limiter.WaitBeforeTry(Key, _start));
        }

        var now = _start;
        foreach (var minutes in new[] { 1, 2, 4, 8, 15, 15 })
        {
            Assert.Equal(TimeSpan.FromMinutes(minutes), limiter.WaitBeforeTry(Key, now));
            now = now.AddMinutes(minutes);
            Assert.Null(limiter.WaitBeforeTry(Key, now));
        }
    }

    // Calls at once read the clock before they reach the limiter, so they can arrive in another order.
    [Fact]
    public void TriesThatArriveOutOfOrderStillGetFiveFreeMisses()
    {
        var limiter = new SignInLimiter();
        for (var miss = 0; miss < 5; miss++)
        {
            Assert.Null(limiter.WaitBeforeTry(Key, _start.AddMilliseconds(-miss)));
        }

        Assert.NotNull(limiter.WaitBeforeTry(Key, _start.AddMilliseconds(-5)));
    }

    [Fact]
    public void ARefusedTryDoesNotMakeTheWaitLonger()
    {
        var limiter = new SignInLimiter();
        for (var miss = 0; miss < 5; miss++)
        {
            limiter.WaitBeforeTry(Key, _start);
        }

        for (var refused = 0; refused < 20; refused++)
        {
            Assert.Equal(TimeSpan.FromSeconds(30), limiter.WaitBeforeTry(Key, _start.AddSeconds(30)));
        }
    }

    [Fact]
    public void ARightPasswordStartsAgainAndOtherAccountsAreNotTouched()
    {
        var limiter = new SignInLimiter();
        for (var miss = 0; miss < 5; miss++)
        {
            limiter.WaitBeforeTry(Key, _start);
        }

        Assert.Null(limiter.WaitBeforeTry("Parent:email:b@example.com", _start));
        limiter.Succeeded(Key);
        Assert.Null(limiter.WaitBeforeTry(Key, _start));
    }

    [Fact]
    public void MissesAreForgottenAfterAnHour()
    {
        var limiter = new SignInLimiter();
        for (var miss = 0; miss < 4; miss++)
        {
            limiter.WaitBeforeTry(Key, _start);
        }

        var later = _start.AddMinutes(61);
        for (var miss = 0; miss < 5; miss++)
        {
            Assert.Null(limiter.WaitBeforeTry(Key, later));
        }

        Assert.NotNull(limiter.WaitBeforeTry(Key, later));
    }
}
