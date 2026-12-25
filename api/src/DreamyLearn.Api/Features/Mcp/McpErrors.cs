using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Media.Uploads;
using DreamyLearn.Api.Features.Proposals;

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

    public const string InvalidContent = "invalid_content";
    public const string ChangedSince = "changed_since";
    public const string NotDraft = "not_draft";
    public const string NotReady = "lesson_not_ready";
    public const string PlaceMismatch = "lesson_place_mismatch";
    public const string SlugTaken = "slug_taken";
    public const string OpenVersionExists = "open_version_exists";
    public const string TooManyDrafts = "too_many_open_drafts";
    public const string InvalidPictureText = "invalid_picture_text";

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
        [ChangedSince] = "The content changed since you read it. Read it again, then make your change in the new content.",
        [NotDraft] = "Only a draft can be changed or sent. Look at its state with get_lesson.",
        [NotReady] = "Nothing was sent. Correct the problems with update_lesson, then send it again.",
        [PlaceMismatch] = "The content names another lesson, island, level or language than the lesson has. Leave out lessonId, island, level and contentLanguage.",
        [SlugTaken] = "This slug was used before and is never given again. Choose another or leave it out.",
        [OpenVersionExists] = "You already have an open version of this lesson. Continue with that one; list_my_work shows it.",
        [TooManyDrafts] = "This person has too many open lesson drafts. Finish and send some of them first.",
        [InvalidPictureText] = "Give a name (at most 80 characters), a source (at most 300) and a tool (at most 60), without invisible characters.",
        [PictureUploads.TooManyWaiting] = "This person has too many pictures that nothing uses yet. Use them in a lesson or a proposal first.",
        [ProposalErrors.NotOpen] = "This proposal is decided or withdrawn already. Make a new one.",
        [ProposalErrors.TooManyOpen] = "This person has too many open proposals. Wait until some are decided.",
        [LessonRequestValidator.InvalidTitle] = "A title needs both languages, at most 80 characters each, without code or links.",
        [LessonRequestValidator.InvalidSlug] = "A slug has at most 60 small letters, digits and single dashes. Leave it out to get one from the title.",
    };

    public static string HintFor(string code) => _hints.GetValueOrDefault(code, "Read the problems, correct them and try again.");
}
