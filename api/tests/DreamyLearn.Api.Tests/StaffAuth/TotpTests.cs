using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth.SecondStep;
using Microsoft.Extensions.Options;

namespace DreamyLearn.Api.Tests.StaffAuth;

public sealed class TotpTests
{
    // The secret and the numbers of RFC 6238, appendix B; the apps show the last 6 of the 8 digits.
    private static readonly byte[] _secret = Encoding.ASCII.GetBytes("12345678901234567890");

    [Theory]
    [InlineData(59, "287082")]
    [InlineData(1111111109, "081804")]
    [InlineData(1111111111, "050471")]
    [InlineData(1234567890, "005924")]
    [InlineData(2000000000, "279037")]
    [InlineData(20000000000, "353130")]
    public void CodesAreThoseOfTheStandard(long seconds, string expected) =>
        Assert.Equal(expected, Totp.CodeAt(_secret, Totp.StepAt(DateTimeOffset.FromUnixTimeSeconds(seconds))));

    [Theory]
    [InlineData(-2, false)]
    [InlineData(-1, true)]
    [InlineData(0, true)]
    [InlineData(1, true)]
    [InlineData(2, false)]
    public void OnlyCodesCloseToNowCount(int stepsAway, bool isAccepted)
    {
        var now = DateTimeOffset.FromUnixTimeSeconds(1_800_000_000);
        var step = Totp.StepAt(now) + stepsAway;

        Assert.Equal(isAccepted ? step : null, Totp.FindStep(_secret, Totp.CodeAt(_secret, step), now, lastUsedStep: 0));
        Assert.Null(Totp.FindStep(_secret, Totp.CodeAt(_secret, step), now, lastUsedStep: step));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("12345")]
    [InlineData("１２３４５６")]
    public void OtherTextIsNoCode(string? typed) =>
        Assert.Null(Totp.FindStep(_secret, typed, DateTimeOffset.UnixEpoch.AddDays(1), lastUsedStep: 0));

    [Fact]
    public void TheSecretIsWrittenAsTheAppsReadIt()
    {
        Assert.Equal("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", Totp.ToBase32(_secret));
        Assert.Equal("MZXW6YQ", Totp.ToBase32(Encoding.ASCII.GetBytes("foob")));
    }

    [Fact]
    public void ASealedSecretOpensOnlyForItsOwnerWithTheSameKey()
    {
        var owner = Guid.NewGuid();
        var box = NewBox();
        var sealedSecret = box.Seal(_secret, owner);

        Assert.Equal(_secret, box.Open(sealedSecret, owner));
        Assert.NotEqual(sealedSecret, box.Seal(_secret, owner));
        Assert.ThrowsAny<CryptographicException>(() => box.Open(sealedSecret, Guid.NewGuid()));
        Assert.ThrowsAny<CryptographicException>(() => NewBox().Open(sealedSecret, owner));
    }

    [Theory]
    [InlineData("short")]
    [InlineData("c2hvcnQ=")]
    public void AWrongKeyIsNoticedAtOnce(string key) =>
        Assert.Throws<InvalidOperationException>(() => new SecretBox(Options.Create(new SecondStepOptions { Key = key })));

    [Fact]
    public void RecoveryCodesForgiveHowTheyAreTyped()
    {
        var code = RecoveryCodes.Create();

        Assert.Matches(@"\A[A-Z2-9]{4}(-[A-Z2-9]{4}){3}\z", code);
        Assert.Equal(RecoveryCodes.HashOf(code), RecoveryCodes.HashOf($" {code.Replace("-", string.Empty, StringComparison.Ordinal).ToLowerInvariant()} "));
        Assert.Null(RecoveryCodes.HashOf("123456"));
        Assert.Null(RecoveryCodes.HashOf(null));
    }

    [Theory]
    [InlineData(StaffRole.Admin, false, false, true, "setup")]
    [InlineData(StaffRole.Reviewer, false, false, true, "setup")]
    [InlineData(StaffRole.Author, false, false, true, null)]
    [InlineData(StaffRole.Contributor, false, false, true, null)]
    [InlineData(StaffRole.Admin, false, false, false, null)]
    [InlineData(StaffRole.Admin, true, false, false, "code")]
    [InlineData(StaffRole.Author, true, false, true, "code")]
    [InlineData(StaffRole.Admin, true, true, true, null)]
    // A cookie alone never replaces a setup that is missing.
    [InlineData(StaffRole.Admin, false, true, true, "setup")]
    public void WhatFollowsAfterThePassword(StaffRole role, bool isSetUp, bool isKnownComputer, bool isRequired, string? expected) =>
        Assert.Equal(expected, SecondStepRules.NextAfterPassword(role, isSetUp, isKnownComputer, isRequired));

    private static SecretBox NewBox() =>
        new(Options.Create(new SecondStepOptions { Key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)) }));
}
