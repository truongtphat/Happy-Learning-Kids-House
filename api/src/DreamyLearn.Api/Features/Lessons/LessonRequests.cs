using System.Text;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Languages;

namespace DreamyLearn.Api.Features.Lessons;

public sealed record CreateLessonRequest(Guid LevelId, LocalizedTextInput? Title);

public sealed record LessonVersionContentRequest(JsonElement Content);

public sealed record LessonTransitionRequest(string? To, string? Note);

public static class LessonRequestValidator
{
    public const string InvalidContent = "invalid_content";
    public const string InvalidTitle = "invalid_title";
    public const string InvalidStatus = "invalid_status";
    public const string NoteRequired = "note_required";
    public const string NoteTooLong = "note_too_long";

    public const int MaxContentBytes = 256 * 1024;
    public const int MaxNoteLength = 2000;
    public const int MaxTitleLength = 80;

    public static IReadOnlyList<string> ValidateTitle(LocalizedTextInput? title) =>
        IsTitle(title?.En) && IsTitle(title?.Vi) ? [] : [InvalidTitle];

    private static bool IsTitle(string? text) =>
        !string.IsNullOrWhiteSpace(text)
        && text.Trim().Length <= MaxTitleLength
        && !text.Contains('<', StringComparison.Ordinal)
        && !text.Any(char.IsControl);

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
