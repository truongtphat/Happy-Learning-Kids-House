using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Media;

namespace DreamyLearn.Api.Tests.Media;

public sealed class MediaRequestValidatorTests
{
    [Fact]
    public void NameIsOptionalAndMayUseTheFullLength()
    {
        Assert.Empty(Validate(null));
        Assert.Empty(Validate("Quả táo đỏ"));
        Assert.Empty(Validate(new string('a', MediaAsset.MaxNameLength)));
    }

    [Fact]
    public void LongNamesAndControlCharactersAreRejected()
    {
        Assert.Equal([MediaRequestValidator.InvalidName], Validate(new string('a', MediaAsset.MaxNameLength + 1)));
        Assert.Equal([MediaRequestValidator.InvalidName], Validate("line\nbreak"));
        Assert.Equal([MediaRequestValidator.InvalidName], Validate("bell\u0007"));
    }

    [Theory]
    [InlineData("en", true)]
    [InlineData("vi", true)]
    [InlineData(null, true)]
    [InlineData("fr", false)]
    [InlineData("VI", false)]
    public void KnowsTheSupportedLanguages(string? locale, bool accepted)
    {
        string[] expected = accepted ? [] : [MediaRequestValidator.InvalidLocale];

        Assert.Equal(expected, MediaRequestValidator.ValidateUpload(new MediaUploadRequest("audio", locale, null), hasFile: true));
        Assert.Equal(expected, MediaRequestValidator.ValidateListQuery(new MediaListQuery(null, locale)));
    }

    private static IReadOnlyList<string> Validate(string? name) =>
        MediaRequestValidator.ValidateUpload(new MediaUploadRequest("image", null, null, name), hasFile: true);
}
