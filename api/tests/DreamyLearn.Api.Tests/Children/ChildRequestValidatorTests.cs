using DreamyLearn.Api.Features.Children;

namespace DreamyLearn.Api.Tests.Children;

public sealed class ChildRequestValidatorTests
{
    private const int CurrentYear = 2026;

    [Fact]
    public void AcceptsAValidChild()
    {
        var request = new CreateChildRequest("Mimi", "bear", CurrentYear - 7, "en", null, null, true);

        Assert.Empty(ChildRequestValidator.Validate(request, CurrentYear));
    }

    [Fact]
    public void RejectsEmptyAndLongNicknames()
    {
        var empty = new CreateChildRequest("", "bear", CurrentYear - 7, "en", null, null, true);
        var blank = new CreateChildRequest("   ", "bear", CurrentYear - 7, "en", null, null, true);
        var tooLong = new CreateChildRequest(new string('a', 41), "bear", CurrentYear - 7, "en", null, null, true);
        var maxLength = new CreateChildRequest(new string('a', 40), "bear", CurrentYear - 7, "en", null, null, true);

        Assert.Contains(ChildRequestValidator.InvalidNickname, ChildRequestValidator.Validate(empty, CurrentYear));
        Assert.Contains(ChildRequestValidator.InvalidNickname, ChildRequestValidator.Validate(blank, CurrentYear));
        Assert.Contains(ChildRequestValidator.InvalidNickname, ChildRequestValidator.Validate(tooLong, CurrentYear));
        Assert.Empty(ChildRequestValidator.Validate(maxLength, CurrentYear));
    }

    [Fact]
    public void RejectsBadAvatarId()
    {
        var request = new CreateChildRequest("Mimi", "Bad Avatar!", CurrentYear - 7, "en", null, null, true);

        Assert.Contains(ChildRequestValidator.InvalidAvatar, ChildRequestValidator.Validate(request, CurrentYear));
    }

    [Fact]
    public void RejectsBirthYearsOutsideTheKidRange()
    {
        var tooYoung = new CreateChildRequest("Mimi", "bear", CurrentYear - 2, "en", null, null, true);
        var tooOld = new CreateChildRequest("Mimi", "bear", CurrentYear - 15, "en", null, null, true);

        Assert.Contains(ChildRequestValidator.InvalidBirthYear, ChildRequestValidator.Validate(tooYoung, CurrentYear));
        Assert.Contains(ChildRequestValidator.InvalidBirthYear, ChildRequestValidator.Validate(tooOld, CurrentYear));
    }

    [Theory]
    [InlineData("vi", true)]
    [InlineData("VI", false)]
    [InlineData(null, false)]
    public void KnowsTheSupportedLanguages(string? locale, bool accepted)
    {
        var request = new CreateChildRequest("Mimi", "bear", CurrentYear - 7, locale, null, null, true);
        string[] expected = accepted ? [] : [ChildRequestValidator.InvalidLocale];

        Assert.Equal(expected, ChildRequestValidator.Validate(request, CurrentYear));
    }

    [Fact]
    public void RejectsUnknownLocale()
    {
        var request = new CreateChildRequest("Mimi", "bear", CurrentYear - 7, "fr", null, null, true);

        Assert.Contains(ChildRequestValidator.InvalidLocale, ChildRequestValidator.Validate(request, CurrentYear));
    }
}
