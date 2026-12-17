using DreamyLearn.Api.Features.Children;

namespace DreamyLearn.Api.Tests.Children;

public sealed class PicturePinTests
{
    [Fact]
    public void AcceptsThreePicturesFromTheSet()
    {
        Assert.True(PicturePin.Validate(["sun", "moon", "star"]));
    }

    [Fact]
    public void RejectsWrongLengthOrUnknownPictures()
    {
        Assert.False(PicturePin.Validate(["sun", "moon"]));
        Assert.False(PicturePin.Validate(["sun", "moon", "star", "tree"]));
        Assert.False(PicturePin.Validate(null));
        Assert.False(PicturePin.Validate(["sun", "moon", "dog"]));
    }

    [Fact]
    public void NormalizeJoinsWithDashes()
    {
        Assert.Equal("sun-moon-star", PicturePin.Normalize(["sun", "moon", "star"]));
    }
}
