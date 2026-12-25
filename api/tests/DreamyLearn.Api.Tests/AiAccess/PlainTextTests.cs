using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Tests.Security;

namespace DreamyLearn.Api.Tests.AiAccess;

public sealed class PlainTextTests
{
    [Theory]
    [Trait(Attack.Number, "D13")]
    [InlineData("Hi\U000E0041\U000E0042")] // The invisible copy of the alphabet, which an AI can read.
    [InlineData("a\U000E0101b")]
    [InlineData("a\uFE01b")]
    [InlineData("a\u3164b")]
    [InlineData("a\u2800b")]
    [InlineData("a\uFFA0b")]
    [InlineData("a\u034Fb")]
    [InlineData("a\u202Eb")]
    [InlineData("a\u200Bb")]
    [InlineData("a\u00ADb")]
    [InlineData("a\u2028b")]
    [InlineData("a\uE000b")]
    [InlineData("a\u0301\u0301\u0301\u0301\u0301")]
    [InlineData("a\u0000b")]
    public void InvisibleTextIsRefused(string text)
    {
        Assert.Null(PlainText.Read(text, 100));
        Assert.Null(PlainText.Read(text, 100, allowLines: true));
    }

    [Fact]
    [Trait(Attack.Number, "D13")]
    public void HalfOfACharacterIsRefused() => Assert.Null(PlainText.Read("a" + (char)0xD800, 100));

    [Theory]
    [InlineData("Nguyễn Thị Ánh Tuyết")]
    [InlineData("e\u0302\u0301 in parts")]
    [InlineData("A boat ⛵️ and a cat 🐱!")]
    [InlineData("山田 花子, Мария, สมชาย ที่นี่")]
    public void NamesAndEmojisStay(string text) => Assert.Equal(text, PlainText.Read($" {text} ", 100));

    [Fact]
    public void LinesAreOnlyForLongTexts()
    {
        Assert.Null(PlainText.Read("One\nTwo", 100));
        Assert.Equal("One\r\nTwo", PlainText.Read("One\r\nTwo", 100, allowLines: true));
    }
}
