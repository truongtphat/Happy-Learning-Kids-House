using System.Text;
using System.Text.Json;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Lessons;

public sealed record LessonVersionContentRequest(JsonElement Content);

public sealed record LessonTransitionRequest(string? To, string? Note);

public static class LessonRequestValidator
{
    public const string InvalidContent = "invalid_content";
    public const string InvalidStatus = "invalid_status";
    public const string NoteRequired = "note_required";
    public const string NoteTooLong = "note_too_long";

    public const int MaxContentBytes = 256 * 1024;
    public const int MaxNoteLength = 2000;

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
