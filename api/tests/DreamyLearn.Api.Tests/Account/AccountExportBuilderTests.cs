using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Account;

namespace DreamyLearn.Api.Tests.Account;

public sealed class AccountExportBuilderTests
{
    private const string PasswordHashValue = "AQAAAAEAACcQAAAAEXAMPLEPASSWORDHASH==";
    private const string PicturePinHashValue = "AQAAAAEAACcQAAAAEXAMPLEPINHASH==";
    private static readonly DateTimeOffset _now = new(2026, 12, 18, 9, 0, 0, TimeSpan.Zero);

    [Fact]
    public void NeverContainsSecrets()
    {
        var parent = NewParent();
        var child = NewChild(parent.Id, "Mia", picturePinHash: PicturePinHashValue);

        var export = AccountExportBuilder.Build(_now, parent, [child], [], [], []);
        var json = JsonSerializer.Serialize(export, JsonSerializerOptions.Web);

        Assert.DoesNotContain("passwordHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("picturePinHash", json, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain(PasswordHashValue, json, StringComparison.Ordinal);
        Assert.DoesNotContain(PicturePinHashValue, json, StringComparison.Ordinal);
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
        var playDays = new[]
        {
            new ChildPlayDay { ChildId = mia.Id, Day = new DateOnly(2026, 12, 18), Seconds = 420, UpdatedAt = _now },
            new ChildPlayDay { ChildId = leo.Id, Day = new DateOnly(2026, 12, 17), Seconds = 90, UpdatedAt = _now },
        };
        var rewards = new[]
        {
            new ChildRewardRow(mia.Id, "first-lesson", _now),
            new ChildRewardRow(leo.Id, "five-lessons", _now),
        };

        var export = AccountExportBuilder.Build(_now, parent, [mia, leo], lessonProgress, playDays, rewards);

        Assert.Equal(2, export.Children.Count);
        var miaExport = export.Children.Single(child => child.Id == mia.Id);
        var leoExport = export.Children.Single(child => child.Id == leo.Id);
        Assert.Equal(["counting-1"], miaExport.LessonProgress.Select(progress => progress.LessonId));
        Assert.Equal(["counting-1", "counting-2"], leoExport.LessonProgress.Select(progress => progress.LessonId));
        Assert.Equal(420, miaExport.PlayDays.Single().Seconds);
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

        var export = AccountExportBuilder.Build(_now, parent, [withPin, withoutPin], [], [], []);

        Assert.True(export.Children.Single(child => child.Id == withPin.Id).HasPicturePin);
        Assert.False(export.Children.Single(child => child.Id == withoutPin.Id).HasPicturePin);
    }

    private static ParentAccount NewParent() => new()
    {
        Id = Guid.NewGuid(),
        Email = "parent@example.com",
        PasswordHash = PasswordHashValue,
        UiLocale = "en",
        ConsentAt = _now,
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
