namespace DreamyLearn.Api.Features.Drafting;

public sealed record DraftObjective(string En, string Vi);

public sealed record DraftRequest(
    DraftObjective? Objective,
    string Island,
    int Level,
    IReadOnlyList<string> ActivityTypes,
    string Topic);

public static class DraftRequestValidator
{
    public const string InvalidRequest = "invalid_request";
    public const string InvalidActivityType = "invalid_activity_type";

    public static readonly IReadOnlyList<string> SupportedActivityTypes =
        ["listen-and-pick", "tap-choice", "drag-match", "count-objects", "sequence"];

    private const int MaxTextLength = 200;
    private const int MaxIslandLength = 40;
    private const int MaxLevel = 99;
    private const int MaxActivityTypes = 5;

    public static IReadOnlyList<string> Validate(DraftRequest request)
    {
        if (!HasValidShape(request))
        {
            return [InvalidRequest];
        }

        return request.ActivityTypes.All(SupportedActivityTypes.Contains) ? [] : [InvalidActivityType];
    }

    private static bool HasValidShape(DraftRequest request) =>
        IsText(request.Island, MaxIslandLength)
        && request.Level is >= 1 and <= MaxLevel
        && IsText(request.Topic, MaxTextLength)
        && request.ActivityTypes is { Count: >= 1 and <= MaxActivityTypes }
        && (request.Objective is null || IsObjectiveValid(request.Objective));

    private static bool IsObjectiveValid(DraftObjective objective) =>
        IsText(objective.En, MaxTextLength) && IsText(objective.Vi, MaxTextLength);

    private static bool IsText(string? value, int maxLength) =>
        !string.IsNullOrWhiteSpace(value) && value.Length <= maxLength;
}
