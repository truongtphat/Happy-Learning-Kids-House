using DreamyLearn.Api.Features.Drafting;

namespace DreamyLearn.Api.Tests.Drafting;

public sealed class DraftPromptBuilderTests
{
    [Fact]
    public void PromptContainsRequestFieldsAndEveryActivityType()
    {
        var request = DraftingTestData.Request();

        var prompt = DraftPromptBuilder.Build(request);

        Assert.Contains(request.Objective!.En, prompt, StringComparison.Ordinal);
        Assert.Contains(request.Objective.Vi, prompt, StringComparison.Ordinal);
        Assert.Contains(request.Island, prompt, StringComparison.Ordinal);
        Assert.Contains($"Level: {request.Level}", prompt, StringComparison.Ordinal);
        Assert.Contains("count-objects", prompt, StringComparison.Ordinal);
        Assert.Contains("tap-choice", prompt, StringComparison.Ordinal);
    }

    [Fact]
    public void PromptContainsNoEmailOrAtSign()
    {
        var prompt = DraftPromptBuilder.Build(DraftingTestData.Request());

        Assert.DoesNotContain("@", prompt, StringComparison.Ordinal);
    }

    [Fact]
    public void PromptAsksForEnglishAndVietnamese()
    {
        var prompt = DraftPromptBuilder.Build(DraftingTestData.Request());

        Assert.Contains("English", prompt, StringComparison.Ordinal);
        Assert.Contains("Vietnamese", prompt, StringComparison.Ordinal);
    }
}
