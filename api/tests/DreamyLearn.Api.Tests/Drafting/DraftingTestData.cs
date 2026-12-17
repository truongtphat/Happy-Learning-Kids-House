using DreamyLearn.Api.Features.Drafting;

namespace DreamyLearn.Api.Tests.Drafting;

public static class DraftingTestData
{
    public const string ValidDraft = """
        {"schemaVersion":1,"lessonId":"draft-count-apples","island":"math","level":3,
         "objective":{"en":"Count apples","vi":"Dem tao"},"estimatedMinutes":5,"curriculum":[],
         "activities":[{"id":"a1","type":"tap-choice","prompt":{"en":"How many?","vi":"Bao nhieu?"}}],
         "rewards":{"stars":3,"xp":10}}
        """;

    public static DraftRequest Request() => new(
        new DraftObjective("Count apples", "Dem tao"),
        "math",
        3,
        ["count-objects", "tap-choice"],
        "Counting apples");
}
