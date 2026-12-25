using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Features.Media;
using DreamyLearn.Api.Features.Media.Pictures;
using DreamyLearn.Api.Features.Proposals;
using DreamyLearn.Api.Features.Proposals.Kinds;
using DreamyLearn.Api.Tests.Lessons.Checks;
using DreamyLearn.Api.Tests.Media.Pictures;
using DreamyLearn.Api.Tests.Proposals;
using SkiaSharp;

namespace DreamyLearn.Api.Tests.Security;

/// <summary>Broken data in every shape and for every format: no crash, and what passes is safe.</summary>
public sealed partial class RandomDataTests
{
    private const int Rounds = 10_000;
    private const int PictureRounds = 300;
    private const string Idea = "idea";

    private static readonly SKEncodedImageFormat[] _formats = [SKEncodedImageFormat.Png, SKEncodedImageFormat.Jpeg, SKEncodedImageFormat.Webp];

    // Never shown, and only a file that is in the library is accepted.
    private static readonly HashSet<string> _fileNames = new(StringComparer.Ordinal) { "picture", "image", "background", "crossing", "promptAudio", "targetAudio" };

    // Reading needs no database.
    private static readonly Dictionary<string, (IProposalKind Kind, JsonObject Example)> _proposals = new(StringComparer.Ordinal)
    {
        ["scene"] = (new SceneProposal(null!), SceneWithFriends()),
        ["coloring-picture"] = (new ColoringPictureProposal(null!), ProposalExamples.ColoringPicture("turtle.webp")),
        ["crayons"] = (new CrayonsProposal(null!), ProposalExamples.Crayons()),
        ["level"] = (new LevelProposal(null!, null!), ProposalExamples.Level("math")),
        [Idea] = (new IdeaProposal(null!), ProposalExamples.Idea()),
    };

    [Fact]
    public Task Lessons()
    {
        var good = LessonExamples.Of("good").Select(entry => entry.Example["activity"]!).ToList();
        return RandomRun.RepeatAsync(Rounds, (random, round) =>
        {
            if (Broken(LessonExamples.Lesson(good[round % good.Count]), random, round) is not { } content)
            {
                return;
            }

            var result = LessonContentRules.CheckForReview(content);
            var (stored, _) = LessonContentRules.ReadDraft(content);
            if (result.Problems.Count > 0)
            {
                return;
            }

            Assert.NotNull(stored);
            Assert.Empty(LessonFormat.Check(JsonElement.Parse(stored)));
            Assert.Equal(LessonJson.Hash(content.GetRawText()), LessonJson.Hash(stored));
            AssertSafe(stored, isPlainTextForTheAdmin: false);
        });
    }

    [Theory]
    [InlineData("scene")]
    [InlineData("coloring-picture")]
    [InlineData("crayons")]
    [InlineData("level")]
    [InlineData(Idea)]
    public Task Proposals(string name)
    {
        var (kind, example) = _proposals[name];
        return RandomRun.RepeatAsync(Rounds, (random, round) =>
        {
            if (Broken((JsonObject)example.DeepClone(), random, round) is not { } content)
            {
                return;
            }

            var reading = kind.Read(content);
            if (reading.Problems.Count > 0)
            {
                return;
            }

            var again = kind.Read(JsonElement.Parse(reading.ContentJson!));
            Assert.Empty(again.Problems);
            Assert.Equal(reading.ContentJson, again.ContentJson);
            AssertSafe(reading.ContentJson!, isPlainTextForTheAdmin: name == Idea);
        });
    }

    [Fact]
    public async Task Pictures()
    {
        using var cleaner = new PictureCleaner();
        var good = _formats.Select(format => PictureSamples.Figure(format, side: 64)).ToList();
        var uses = Enum.GetValues<PictureUse>();
        await RandomRun.RepeatAsync(PictureRounds, async (random, round) =>
        {
            var file = BrokenFile(good[round % good.Count], random);

            var cleaned = await cleaner.CleanAsync(file, uses[random.Next(uses.Length)], TestContext.Current.CancellationToken);

            Assert.NotEqual(cleaned.WebP is null, cleaned.Error is null);
            if (cleaned.WebP is { } webP)
            {
                Assert.Equal("image/webp", MediaSniffer.Detect(webP)?.ContentType);
            }
        });
    }

    // First in the fields, then in every second round in the text itself. Null when it is no JSON any more: that is refused earlier.
    private static JsonElement? Broken(JsonNode content, Random random, int round)
    {
        for (var change = 0; change <= round % 3; change++)
        {
            RandomChange.Apply(content, random);
        }

        var text = content.ToJsonString();
        try
        {
            return JsonElement.Parse(round % 2 == 0 ? text : RandomText.Apply(text, random));
        }
        catch (JsonException)
        {
            return null;
        }
    }

    private static byte[] BrokenFile(byte[] good, Random random)
    {
        var file = good.ToArray();
        for (var change = random.Next(1, 8); change > 0; change--)
        {
            // The first bytes say how large it is and how to unpack it.
            var last = random.Next(2) == 0 ? Math.Min(64, file.Length) : file.Length;
            file[random.Next(last)] = (byte)random.Next(256);
        }

        return random.Next(4) == 0 ? file[..random.Next(1, file.Length)] : file;
    }

    // Written without our own rules, so that a mistake in them is seen here.
    private static void AssertSafe(string json, bool isPlainTextForTheAdmin)
    {
        foreach (var text in TextsOf(JsonElement.Parse(json)))
        {
            Assert.DoesNotContain(text.EnumerateRunes(), rune => IsHidden(rune, isPlainTextForTheAdmin));
            if (!isPlainTextForTheAdmin)
            {
                Assert.DoesNotMatch(LeadsOutside(), text);
            }
        }
    }

    private static bool IsHidden(Rune rune, bool allowLines) => Rune.GetUnicodeCategory(rune) switch
    {
        UnicodeCategory.Control => !allowLines || rune.Value is not ('\n' or '\r'),
        // A joiner is part of some emoji.
        UnicodeCategory.Format => rune.Value != 0x200D || allowLines,
        UnicodeCategory.LineSeparator or UnicodeCategory.ParagraphSeparator or UnicodeCategory.PrivateUse => true,
        _ => false,
    };

    [GeneratedRegex(@"https?:|\bwww\.|example\.com\b|<script|@", RegexOptions.IgnoreCase)]
    private static partial Regex LeadsOutside();

    private static IEnumerable<string> TextsOf(JsonElement value) => value.ValueKind switch
    {
        JsonValueKind.Object => value.EnumerateObject().Where(field => !_fileNames.Contains(field.Name)).SelectMany(field => TextsOf(field.Value)),
        JsonValueKind.Array => value.EnumerateArray().SelectMany(TextsOf),
        JsonValueKind.String => [value.GetString()!],
        _ => [],
    };

    private static JsonObject SceneWithFriends()
    {
        var scene = ProposalExamples.Scene("pond.webp");
        scene["scene"]!["friends"] = JsonNode.Parse("""
            [{"id":"bird","image":"bird.webp","place":{"x":29,"bottom":13.7,"width":8.5},"phonePlace":{"x":64,"bottom":5,"width":21.5},"move":"hop","turn":0,"flip":false}]
            """);
        return scene;
    }
}
