using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Tests.Languages;

public sealed class LocalizedTextJsonTests
{
    [Fact]
    public void ReadsBothTexts()
    {
        var text = LocalizedTextJson.Parse("""{ "en": "Counting", "vi": "Đếm" }""", "lesson 1");

        Assert.Equal("Counting", text.En);
        Assert.Equal("Đếm", text.Vi);
    }

    [Theory]
    [InlineData("{ broken")]
    [InlineData("null")]
    public void NamesTheOwnerWhenTheTextCannotBeRead(string json)
    {
        var exception = Assert.Throws<InvalidOperationException>(() => LocalizedTextJson.Parse(json, "lesson 1"));

        Assert.Contains("lesson 1", exception.Message, StringComparison.Ordinal);
    }
}
