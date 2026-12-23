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

    private static IReadOnlyList<string> Validate(string? name) =>
        MediaRequestValidator.ValidateUpload(new MediaUploadRequest("image", null, null, name), hasFile: true);
}
