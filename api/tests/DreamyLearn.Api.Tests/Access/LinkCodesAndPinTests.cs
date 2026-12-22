using System.Globalization;
using System.Security.Cryptography;
using System.Text;
using DreamyLearn.Api.Features.Access;

namespace DreamyLearn.Api.Tests.Access;

public sealed class LinkCodesAndPinTests
{
    [Fact]
    public void CreatedCodesAreAcceptedHoweverTheyAreTyped()
    {
        var code = LinkCodes.Create();

        Assert.Equal(LinkCodes.Length, code.Length);
        Assert.Equal(code, LinkCodes.Normalize($" {code[..4]}-{code[4..]} ".ToLowerInvariant()));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("ABCD")]
    [InlineData("ABCDEFG0")]
    [InlineData("ABCDEFGHJKMNPQRSTUVWXYZ")]
    public void OtherTextIsNotACode(string? typed) => Assert.Null(LinkCodes.Normalize(typed));

    [Theory]
    [InlineData("493817", true)]
    [InlineData("111111", false)]
    [InlineData("49381", false)]
    [InlineData("4938170", false)]
    [InlineData("49381a", false)]
    [InlineData(null, false)]
    public void PinIsSixDigitsAndNotAllTheSame(string? pin, bool valid) => Assert.Equal(valid, GrownUpPin.IsValid(pin));

    [Fact]
    public void PinHashCanBeRecomputedFromItsParts()
    {
        var parts = GrownUpPin.Hash("493817").Split('$');

        Assert.Equal(GrownUpPin.Scheme, parts[0]);
        var iterations = int.Parse(parts[1], CultureInfo.InvariantCulture);
        Assert.True(iterations >= 600_000);
        var recomputed = Rfc2898DeriveBytes.Pbkdf2(
            Encoding.UTF8.GetBytes("493817"), Convert.FromBase64String(parts[2]), iterations, HashAlgorithmName.SHA256, 32);
        Assert.Equal(parts[3], Convert.ToBase64String(recomputed));
        Assert.NotEqual(GrownUpPin.Hash("493817"), GrownUpPin.Hash("493817"));
    }
}
