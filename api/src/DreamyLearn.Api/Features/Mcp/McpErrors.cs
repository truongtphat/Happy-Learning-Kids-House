namespace DreamyLearn.Api.Features.Mcp;

/// <summary>The codes an AI tool can get, each with what to do about it. Never more than this about a mistake of ours.</summary>
public static class McpErrors
{
    public const string UnknownTool = "unknown_tool";
    public const string AreaMissing = "area_missing";
    public const string LimitReached = "limit_reached";
    public const string DayLimitReached = "day_limit_reached";
    public const string ConnectionPaused = "connection_paused";
    public const string CannotCount = "try_again_later";
    public const string InvalidArguments = "invalid_arguments";
    public const string InternalError = "internal_error";
    public const string NotFound = "not_found";

    private static readonly Dictionary<string, string> _hints = new(StringComparer.Ordinal)
    {
        [UnknownTool] = "This tool does not exist. List the tools again.",
        [AreaMissing] = "This person may not work in this area. An admin of DreamyLearn can add it.",
        [LimitReached] = "Too many calls in this minute. Wait one minute.",
        [DayLimitReached] = "The calls for today are used up. Continue tomorrow (UTC).",
        [ConnectionPaused] = "Too many calls were refused. Stop calling for 20 minutes.",
        [CannotCount] = "This does not work right now. Try again in a few minutes.",
        [InvalidArguments] = "An argument is missing, unknown or has the wrong kind of value. Look at the schema of this tool.",
        [InternalError] = "Something went wrong on our side. Nothing was saved.",
        [NotFound] = "This does not exist, or it is not yours.",
    };

    public static string HintFor(string code) => _hints.GetValueOrDefault(code, "Read the problems, correct them and try again.");
}
