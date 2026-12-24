using DreamyLearn.Api.Features.Auth;

namespace DreamyLearn.Api.Tests.Auth;

public sealed class AuthRequestValidatorTests
{
    [Fact]
    public void AcceptsAValidRegistration()
    {
        var request = new RegisterRequest("parent@example.com", "a-long-enough-password", "en", true, ConsentVersions.Current);

        Assert.Empty(AuthRequestValidator.ValidateRegistration(request));
    }

    [Fact]
    public void RejectsBadEmailShortPasswordBadLocaleAndMissingConsent()
    {
        var request = new RegisterRequest("not-an-email", "short", "fr", false, null);

        var errors = AuthRequestValidator.ValidateRegistration(request);

        Assert.Contains(AuthRequestValidator.InvalidEmail, errors);
        Assert.Contains(AuthRequestValidator.WeakPassword, errors);
        Assert.Contains(AuthRequestValidator.InvalidLocale, errors);
        Assert.Contains(AuthRequestValidator.ConsentRequired, errors);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("2020-01-01")]
    public void RejectsAnUnknownConsentText(string? version)
    {
        var request = new RegisterRequest("parent@example.com", "a-long-enough-password", "en", true, version);

        Assert.Equal([AuthRequestValidator.ConsentOutdated], AuthRequestValidator.ValidateRegistration(request));
    }

    [Theory]
    [InlineData("vi", true)]
    [InlineData("VI", false)]
    [InlineData(null, false)]
    public void KnowsTheSupportedLanguages(string? locale, bool accepted)
    {
        var request = new RegisterRequest("parent@example.com", "a-long-enough-password", locale, true, ConsentVersions.Current);
        string[] expected = accepted ? [] : [AuthRequestValidator.InvalidLocale];

        Assert.Equal(expected, AuthRequestValidator.ValidateRegistration(request));
    }

    [Fact]
    public void NormalizesEmail()
    {
        Assert.Equal("parent@example.com", AuthRequestValidator.NormalizeEmail("  Parent@Example.COM "));
    }
}
