using System.Text;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Lessons.Checks;

namespace DreamyLearn.Api.Features.Lessons;

/// <param name="Slug">The name for addresses; made from the English title when left out.</param>
/// <param name="Content">A first draft; an empty one when left out. Its place comes from the level.</param>
public sealed record CreateLessonRequest(Guid LevelId, LocalizedTextInput? Title, string? Slug = null, JsonElement? Content = null);

public sealed record CreateLevelRequest(Guid IslandId, LocalizedTextInput? Title, string? ContentLanguage = null);

public sealed record LevelOrderRequest(IReadOnlyList<Guid>? LevelIds);

public sealed record LessonVersionContentRequest(JsonElement Content);

/// <param name="ContentHash">Needed for publishing: the hash of the content that was shown.</param>
public sealed record LessonTransitionRequest(string? To, string? Note, string? ContentHash = null);

public static class LessonRequestValidator
{
    public const string InvalidContent = "invalid_content";
    public const string InvalidTitle = "invalid_title";
    public const string InvalidSlug = "invalid_slug";
    public const string InvalidLanguage = "invalid_language";
    public const string InvalidStatus = "invalid_status";
    public const string NoteRequired = "note_required";
    public const string NoteTooLong = "note_too_long";

    public const int MaxContentBytes = 256 * 1024;
    public const int MaxNoteLength = 2000;
    public const int MaxTitleLength = 80;

    public static IReadOnlyList<string> ValidateNewLesson(CreateLessonRequest request)
    {
        var errors = new List<string>(ValidateTitle(request.Title));
        if (request.Slug is not null && !LessonSlugMaker.IsPossible(request.Slug))
        {
            errors.Add(InvalidSlug);
        }

        if (request.Content is { } content)
        {
            errors.AddRange(ValidateContent(content));
        }

        return errors;
    }

    public static IReadOnlyList<string> ValidateNewLevel(CreateLevelRequest request) =>
        request.ContentLanguage is null || SupportedLanguages.Contains(request.ContentLanguage)
            ? ValidateTitle(request.Title)
            : [.. ValidateTitle(request.Title), InvalidLanguage];

    public static IReadOnlyList<string> ValidateTitle(LocalizedTextInput? title) =>
        IsTitle(title?.En) && IsTitle(title?.Vi) ? [] : [InvalidTitle];

    private static bool IsTitle(string? text) =>
        !string.IsNullOrWhiteSpace(text)
        && text.Trim().Length <= MaxTitleLength
        && !text.Contains('<', StringComparison.Ordinal)
        && LessonContentRules.FindTextProblem(text.Trim()) is null;

    public static IReadOnlyList<string> ValidateContent(JsonElement content)
    {
        if (content.ValueKind != JsonValueKind.Object)
        {
            return [InvalidContent];
        }

        return Encoding.UTF8.GetByteCount(content.GetRawText()) > MaxContentBytes ? [InvalidContent] : [];
    }

    public static IReadOnlyList<string> ValidateTransition(LessonTransitionRequest request)
    {
        if (!LessonVersionStatusNames.TryParse(request.To, out var target))
        {
            return [InvalidStatus];
        }

        if (request.Note?.Length > MaxNoteLength)
        {
            return [NoteTooLong];
        }

        if (target == LessonVersionStatus.Draft && string.IsNullOrWhiteSpace(request.Note))
        {
            return [NoteRequired];
        }

        return [];
    }
}
