using System.Globalization;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.ArtCorner;
using DreamyLearn.Api.Features.Languages;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Mcp.Tools.Lessons;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Pictures;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Features.Proposals.Kinds;
using DreamyLearn.Api.Features.Scenes;

namespace DreamyLearn.Api.Features.Mcp.Guides;

/// <summary>What the guides write as {{name}}: limits and lists, straight from the checks, so a guide cannot say something else.</summary>
public static class GuideFacts
{
    private const int Kilobyte = 1024;

    public static IReadOnlyDictionary<string, string> All { get; } = new Dictionary<string, string>(StringComparer.Ordinal)
    {
        ["languages"] = Codes(SupportedLanguages.All),
        ["calls.minute"] = Number(CallLimits.PerMinute),
        ["calls.day"] = Number(CallLimits.PerDay),
        ["calls.guestDay"] = Number(CallLimits.PerDayOfGuest),
        ["lessons.open"] = Number(OpenDraftLimit.MaxOpen),
        ["proposals.open"] = Number(ProposalService.MaxOpen),

        ["lesson.types"] = Codes(LessonFormat.Types),
        ["lesson.poses"] = Codes(LessonFormat.Poses),
        ["lesson.frameworks"] = Codes(LessonFormat.Frameworks),
        ["lesson.minutes"] = $"{LessonLimits.Minutes}",
        ["lesson.symbolLength"] = Number(LessonLimits.SymbolLength),
        ["lesson.choices"] = $"{LessonLimits.Choices}",
        ["lesson.manyChoices"] = $"{LessonLimits.ManyChoices}",
        ["lesson.count"] = $"{LessonLimits.Count}",
        ["lesson.pairs"] = $"{LessonLimits.Pairs}",
        ["lesson.sequence"] = $"{LessonLimits.SequenceItems}",
        ["lesson.groups"] = $"{LessonLimits.Groups}",
        ["lesson.groupItems"] = $"{LessonLimits.GroupItems}",
        ["lesson.blanks"] = $"{LessonLimits.Blanks}",
        ["lesson.tiles"] = $"{LessonLimits.Tiles}",
        ["lesson.accepted"] = $"{LessonLimits.AcceptedAnswers}",
        ["lesson.answerLength"] = Number(LessonLimits.AnswerLength),
        ["lesson.sampleLength"] = Number(LessonLimits.SampleLength),

        ["picture.lesson"] = Stored(PictureUse.Lesson),
        ["picture.coloring"] = Stored(PictureUse.Coloring),
        ["picture.background"] = Stored(PictureUse.Background),
        ["picture.friend"] = Stored(PictureUse.Friend),
        ["picture.uploadMegabytes"] = Number((int)(MediaRequestValidator.MaxImageBytes / Kilobyte / Kilobyte)),
        ["picture.side"] = Number(PictureCleaner.MaxSide),

        ["art.themes"] = Codes(ArtCornerRules.Themes),
        ["art.nameLength"] = Number(ArtCornerRules.MaxNameLength),
        ["art.pictures"] = Number(ArtCornerRules.MaxPictures),
        ["art.boxes"] = Number(ArtCornerRules.MaxBoxes),
        ["art.colors"] = Number(ArtCornerRules.MaxColors),
        ["art.sizes"] = $"{new NumberRange(ArtCornerRules.MinSizes, ArtCornerRules.MaxSizes)}",
        ["art.thinnest"] = Number(ArtCornerRules.ThinnestCrayon),
        ["art.thickest"] = Number(ArtCornerRules.ThickestCrayon),

        ["scene.head"] = Codes(SceneContentRules.HeadItems),
        ["scene.scarf"] = Codes(SceneContentRules.ScarfColors),
        ["scene.backpack"] = Codes(SceneContentRules.BackpackColors),
        ["scene.moves"] = Codes(SceneContentRules.Moves),
        ["scene.cheers"] = Codes(SceneContentRules.CheerKinds),
        ["scene.place"] = $"{new NumberRange(SceneContentRules.LowestPlace, SceneContentRules.HighestPlace)}",
        ["scene.width"] = $"{new NumberRange(SceneContentRules.SmallestWidth, SceneContentRules.LargestWidth)}",
        ["scene.friends"] = Number(SceneContentRules.MaxFriends),
        ["scene.kilobytes"] = Number(SceneContentRules.MaxPictureBytes / Kilobyte),
        ["scene.nameLength"] = Number(SceneContentRules.MaxNameLength),

        ["idea.titleLength"] = Number(ContentProposal.MaxTitleLength),
        ["idea.textLength"] = Number(IdeaProposal.MaxTextLength),
    };

    private static string Number(int value) => value.ToString("N0", CultureInfo.InvariantCulture);

    private static string Codes(IEnumerable<string> values) => string.Join(", ", values.Select(value => $"`{value}`"));

    private static string Stored(PictureUse use)
    {
        var limits = PictureLimits.Of(use);
        return $"{Number(limits.Side)} pixels, {Number(limits.Bytes / Kilobyte)} KB";
    }
}
