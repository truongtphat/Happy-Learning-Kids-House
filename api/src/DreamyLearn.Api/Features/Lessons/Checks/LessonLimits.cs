namespace DreamyLearn.Api.Features.Lessons.Checks;

/// <summary>Smallest and largest number that is right.</summary>
public sealed record NumberRange(int Min, int Max)
{
    public override string ToString() => $"{Min} to {Max}";
}

/// <summary>How much a question may hold. The checks and the guide for AI tools both read it here.</summary>
public static class LessonLimits
{
    public const int SymbolLength = 8;
    public const int AnswerLength = 40;
    public const int SampleLength = 60;

    public static NumberRange Choices { get; } = new(2, 4);
    public static NumberRange ManyChoices { get; } = new(3, 6);
    public static NumberRange Pairs { get; } = new(2, 4);
    public static NumberRange Count { get; } = new(1, 10);
    public static NumberRange CountChoices { get; } = new(0, 20);
    public static NumberRange SequenceItems { get; } = new(3, 5);
    public static NumberRange Groups { get; } = new(2, 3);
    public static NumberRange GroupItems { get; } = new(3, 8);
    public static NumberRange Blanks { get; } = new(1, 3);
    public static NumberRange Tiles { get; } = new(2, 6);
    public static NumberRange AcceptedAnswers { get; } = new(1, 8);
    public static NumberRange Minutes { get; } = new(1, 15);
    public static NumberRange Stars { get; } = new(1, 3);
}
