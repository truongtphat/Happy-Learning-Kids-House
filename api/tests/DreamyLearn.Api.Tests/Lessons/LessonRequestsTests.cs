using System.Text.Json;
using DreamyLearn.Api.Features.Lessons;

namespace DreamyLearn.Api.Tests.Lessons;

public sealed class LessonRequestsTests
{
    [Theory]
    [InlineData("{\"title\":\"Counting\"}")]
    [InlineData("{}")]
    public void ContentMustBeAJsonObject(string json)
    {
        var content = JsonSerializer.Deserialize<JsonElement>(json);

        Assert.Empty(LessonRequestValidator.ValidateContent(content));
    }

    [Theory]
    [InlineData("[]")]
    [InlineData("\"text\"")]
    [InlineData("42")]
    [InlineData("null")]
    public void ContentThatIsNotAnObjectIsRefused(string json)
    {
        var content = JsonSerializer.Deserialize<JsonElement>(json);

        Assert.Equal([LessonRequestValidator.InvalidContent], LessonRequestValidator.ValidateContent(content));
    }

    [Fact]
    public void ContentAboveTwoHundredFiftySixKilobytesIsRefused()
    {
        var oversized = "{\"text\":\"" + new string('a', LessonRequestValidator.MaxContentBytes) + "\"}";
        var content = JsonSerializer.Deserialize<JsonElement>(oversized);

        Assert.Equal([LessonRequestValidator.InvalidContent], LessonRequestValidator.ValidateContent(content));
    }

    [Fact]
    public void UnknownTargetStatusIsRefused()
    {
        var errors = LessonRequestValidator.ValidateTransition(new LessonTransitionRequest("published_now", null));

        Assert.Equal([LessonRequestValidator.InvalidStatus], errors);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void ReturningToDraftNeedsANote(string? note)
    {
        var errors = LessonRequestValidator.ValidateTransition(new LessonTransitionRequest("draft", note));

        Assert.Equal([LessonRequestValidator.NoteRequired], errors);
    }

    [Fact]
    public void ReturningToDraftWithANoteIsAccepted()
    {
        Assert.Empty(LessonRequestValidator.ValidateTransition(new LessonTransitionRequest("draft", "Make the counting clearer.")));
    }

    [Fact]
    public void SubmitAndPublishDoNotNeedANote()
    {
        Assert.Empty(LessonRequestValidator.ValidateTransition(new LessonTransitionRequest("in_review", null)));
        Assert.Empty(LessonRequestValidator.ValidateTransition(new LessonTransitionRequest("published", null)));
    }

    [Fact]
    public void OverlongNoteIsRefused()
    {
        var note = new string('n', LessonRequestValidator.MaxNoteLength + 1);

        Assert.Equal(
            [LessonRequestValidator.NoteTooLong],
            LessonRequestValidator.ValidateTransition(new LessonTransitionRequest("in_review", note)));
    }
}
