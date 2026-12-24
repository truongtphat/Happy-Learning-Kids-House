using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Account;

namespace DreamyLearn.Api.Tests.Account;

public sealed class AccountExportBuilderTests
{
    private const string PasswordHashValue = "AQAAAAEAACcQAAAAEXAMPLEPASSWORDHASH==";
    private const string GrownUpPinHashValue = "pbkdf2-sha256$600000$EXAMPLESALT==$EXAMPLEHASH==";
    private const string PicturePinHashValue = "AQAAAAEAACcQAAAAEXAMPLEPINHASH==";
    private static readonly AccountExportRows _noRows = new([], [], [], [], [], [], [], [], []);
    private static readonly DateTimeOffset _now = new(2026, 12, 18, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public void NeverContainsSecrets()
    {
        var parent = NewParent();
        var child = NewChild(parent.Id, "Mia", picturePinHash: PicturePinHashValue);

        var export = AccountExportBuilder.Build(_now, parent, [child], _noRows);
        var json = JsonSerializer.Serialize(export, JsonSerializerOptions.Web);

        Assert.DoesNotContain("passwordHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("picturePinHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(PasswordHashValue, json, StringComparison.Ordinal);
        Assert.DoesNotContain(PicturePinHashValue, json, StringComparison.Ordinal);
        Assert.DoesNotContain("EXAMPLEHASH", json, StringComparison.Ordinal);
    }

    [Fact]
    public void ListsEachChildWithProgress()
    {
        var parent = NewParent();
        var mia = NewChild(parent.Id, "Mia");
        var leo = NewChild(parent.Id, "Leo");
        var lessonProgress = new[]
        {
            new LessonProgressRow(mia.Id, "counting-1", 3, _now, 2),
            new LessonProgressRow(leo.Id, "counting-1", 1, null, 1),
            new LessonProgressRow(leo.Id, "counting-2", 2, _now, 4),
        };
        var tablet = Guid.NewGuid();
        var playDays = new[]
        {
            new ChildPlayDay { ChildId = mia.Id, Day = new DateOnly(2026, 12, 18), SourceId = tablet, Seconds = 420, UpdatedAt = _now },
            new ChildPlayDay { ChildId = leo.Id, Day = new DateOnly(2026, 12, 17), SourceId = Guid.NewGuid(), Seconds = 90, UpdatedAt = _now },
        };
        var rewards = new[]
        {
            new ChildRewardRow(mia.Id, "first-lesson", _now),
            new ChildRewardRow(leo.Id, "five-lessons", _now),
        };

        var export = AccountExportBuilder.Build(_now, parent, [mia, leo], _noRows with { LessonProgress = lessonProgress, PlayDays = playDays, Rewards = rewards });

        Assert.Equal(2, export.Children.Count);
        var miaExport = export.Children.Single(child => child.Id == mia.Id);
        var leoExport = export.Children.Single(child => child.Id == leo.Id);
        Assert.Equal(["counting-1"], miaExport.LessonProgress.Select(progress => progress.LessonId));
        Assert.Equal(["counting-1", "counting-2"], leoExport.LessonProgress.Select(progress => progress.LessonId));
        Assert.Equal(new ExportedPlayDay(new DateOnly(2026, 12, 18), tablet, 420, 0, 0), miaExport.PlayDays.Single());
        Assert.Equal(90, leoExport.PlayDays.Single().Seconds);
        Assert.Equal(["first-lesson"], miaExport.Rewards.Select(reward => reward.Slug));
        Assert.Equal(["five-lessons"], leoExport.Rewards.Select(reward => reward.Slug));
    }

    [Fact]
    public void HasPicturePinIsBoolean()
    {
        var parent = NewParent();
        var withPin = NewChild(parent.Id, "Mia", picturePinHash: PicturePinHashValue);
        var withoutPin = NewChild(parent.Id, "Leo");

        var export = AccountExportBuilder.Build(_now, parent, [withPin, withoutPin], _noRows);

        Assert.True(export.Children.Single(child => child.Id == withPin.Id).HasPicturePin);
        Assert.False(export.Children.Single(child => child.Id == withoutPin.Id).HasPicturePin);
    }

    [Fact]
    public void ListsEveryLearningEventInOrderForItsChild()
    {
        var parent = NewParent();
        var mia = NewChild(parent.Id, "Mia");
        var leo = NewChild(parent.Id, "Leo");
        var rows = _noRows with
        {
            LearningEvents =
            [
                NewEventRow(mia.Id, ProgressEventType.Completed, _now, "{\"stars\":3}"),
                NewEventRow(mia.Id, ProgressEventType.Answered, _now.AddMinutes(-1), "{\"correct\":false,\"attempt\":1}"),
                NewEventRow(leo.Id, ProgressEventType.Started, _now, "{}"),
            ],
        };

        var export = AccountExportBuilder.Build(_now, parent, [mia, leo], rows);

        var events = export.Children.Single(child => child.Id == mia.Id).LearningEvents;
        Assert.Equal(["answered", "completed"], events.Select(entry => entry.Type));
        Assert.False(events[0].Details.GetProperty("correct").GetBoolean());
        Assert.Single(export.Children.Single(child => child.Id == leo.Id).LearningEvents);
    }

    [Fact]
    public void ShowsOneSessionPerSignIn()
    {
        var laptop = Guid.NewGuid();
        var rows = _noRows with
        {
            Sessions =
            [
                new SessionRow(laptop, _now.AddDays(-2), _now.AddDays(28)),
                new SessionRow(laptop, _now, _now.AddDays(30)),
                new SessionRow(Guid.NewGuid(), _now.AddDays(-1), _now.AddDays(29)),
            ],
        };

        var export = AccountExportBuilder.Build(_now, NewParent(), [], rows);

        Assert.Equal(2, export.Sessions.Count);
        Assert.Equal(new ExportedSession(_now.AddDays(-2), _now, _now.AddDays(30)), export.Sessions[0]);
    }

    private static LearningEventRow NewEventRow(Guid childId, ProgressEventType type, DateTimeOffset occurredAt, string payload) =>
        new(childId, "counting-1", new ProgressEvent
        {
            Id = Guid.NewGuid(),
            ChildId = childId,
            LessonId = Guid.NewGuid(),
            LessonVersion = 1,
            Type = type,
            PayloadJson = payload,
            OccurredAt = occurredAt,
            ReceivedAt = occurredAt,
        });

    private static ParentAccount NewParent() => new()
    {
        Id = Guid.NewGuid(),
        Email = "parent@example.com",
        PasswordHash = PasswordHashValue,
        GrownUpPinHash = GrownUpPinHashValue,
        UiLocale = "en",
        ConsentAt = _now,
        ConsentVersion = "2026-12-22",
        CreatedAt = _now,
    };

    private static ChildProfile NewChild(Guid parentId, string nickname, string? picturePinHash = null) => new()
    {
        Id = Guid.NewGuid(),
        ParentId = parentId,
        Nickname = nickname,
        AvatarId = "fox",
        BirthYear = 2019,
        UiLocale = "en",
        AutoVoice = false,
        PicturePinHash = picturePinHash,
        CreatedAt = _now,
    };
}
