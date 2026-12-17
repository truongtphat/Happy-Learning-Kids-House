using DreamyLearn.Api.Features.Drafting;

namespace DreamyLearn.Api.Tests.Drafting;

public sealed class DraftResponseParserTests
{
    [Theory]
    [InlineData("{\"schemaVersion\":1}")]
    [InlineData("```json\n{\"schemaVersion\":1}\n```")]
    public void ParsesPlainAndFencedObjects(string text)
    {
        var content = DraftResponseParser.Parse(text);

        Assert.Equal(1, content.GetProperty("schemaVersion").GetInt32());
    }

    [Theory]
    [InlineData("[1,2,3]")]
    [InlineData("\"just a string\"")]
    [InlineData("not json at all")]
    public void RefusesNonObjectsAsBadDraft(string text)
    {
        var exception = Assert.Throws<DraftResponseException>(() => DraftResponseParser.Parse(text));

        Assert.Equal(DraftResponseParser.BadDraft, exception.ErrorCode);
    }

    [Fact]
    public void RefusesDraftsOverTheSizeLimit()
    {
        var text = "{\"text\":\"" + new string('a', 256 * 1024) + "\"}";

        var exception = Assert.Throws<DraftResponseException>(() => DraftResponseParser.Parse(text));

        Assert.Equal(DraftResponseParser.BadDraft, exception.ErrorCode);
    }

    [Theory]
    [InlineData("{\"image\":\"https://example.com/a.png\"}")]
    [InlineData("{\"image\":\"http://example.com/a.png\"}")]
    [InlineData("{\"prompt\":{\"en\":\"<b>Hi</b>\"}}")]
    [InlineData("{\"activities\":[{\"prompt\":{\"en\":\"see HTTPS://x\"}}]}")]
    public void RefusesUrlsAndMarkupAsUnsafeContent(string text)
    {
        var exception = Assert.Throws<DraftResponseException>(() => DraftResponseParser.Parse(text));

        Assert.Equal(DraftResponseParser.UnsafeContent, exception.ErrorCode);
    }
}
