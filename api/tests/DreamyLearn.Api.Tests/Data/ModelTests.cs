using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;

namespace DreamyLearn.Api.Tests.Data;

public sealed class ModelTests
{
    private static readonly string[] _expectedTables =
    [
        "parent_account", "child_profile", "staff_user", "island", "level", "lesson", "lesson_version",
        "media_asset", "picture_upload", "coloring_page", "art_kit", "scene", "scene_version", "voice", "content_proposal",
 "curriculum_tag", "lesson_curriculum", "progress_event", "lesson_practice",
            "lesson_progress",
        "reward", "child_reward", "refresh_token", "child_play_day", "metric_counter",
        "access_pass", "device_link", "device_link_code",
        "guest_key", "password_reset", "security_event", "ai_settings",
        "second_step", "recovery_code", "known_computer",
        "ai_call", "ai_call_count", "ai_usage_day",
        "ai_connect_request", "ai_tool", "ai_connection", "ai_token", "ai_scope",
        "learning_path", "learning_path_item", "learning_path_child",
    ];

    private static readonly DreamyLearnDbContext _context = new(
        new DbContextOptionsBuilder<DreamyLearnDbContext>()
            .UseNpgsql("Host=localhost")
            .UseSnakeCaseNamingConvention()
            .Options);

    [Fact]
    public void TablesMatchTheDataModel()
    {
        var tableNames = _context.Model.GetEntityTypes()
            .Select(entityType => entityType.GetTableName())
            .OfType<string>()
            .ToHashSet();

        Assert.Equal(_expectedTables.OrderBy(name => name), tableNames.OrderBy(name => name));
    }

    [Fact]
    public void ChildProfileStoresOnlyMinimalData()
    {
        var propertyNames = _context.Model.FindEntityType(typeof(ChildProfile))!
            .GetProperties()
            .Select(property => property.Name)
            .OrderBy(name => name);

        var expected = new[]
        {
            "AutoVoice", "AvatarId", "BirthYear", "CreatedAt", "DailyLimitMinutes", "Id", "Nickname",
            "ParentId", "PicturePinHash", "UiLocale", "VoiceEnId", "VoiceViId",
        };
        Assert.Equal(expected, propertyNames);
    }

    [Fact]
    public void MetricCounterHoldsOnlyAnonymousTotals()
    {
        var metricCounter = _context.Model.FindEntityType(typeof(MetricCounter))!;

        Assert.Equal(
            ["Bucket", "Count", "Day", "Device", "Name"],
            metricCounter.GetProperties().Select(property => property.Name).OrderBy(name => name));
        Assert.Empty(metricCounter.GetForeignKeys());
    }

    [Fact]
    public void EmailsAreUnique()
    {
        var parentEmailIndex = _context.Model.FindEntityType(typeof(ParentAccount))!
            .GetIndexes()
            .Single(index => index.Properties.Select(property => property.Name).SequenceEqual(["Email"]));
        var staffEmailIndex = _context.Model.FindEntityType(typeof(StaffUser))!
            .GetIndexes()
            .Single(index => index.Properties.Select(property => property.Name).SequenceEqual(["Email"]));

        Assert.True(parentEmailIndex.IsUnique);
        Assert.True(staffEmailIndex.IsUnique);
    }

    [Fact]
    public void ProgressEventIdIsClientGenerated()
    {
        var idProperty = _context.Model.FindEntityType(typeof(ProgressEvent))!.FindProperty(nameof(ProgressEvent.Id));

        Assert.Equal(ValueGenerated.Never, idProperty!.ValueGenerated);
    }

    [Fact]
    public void JsonColumnsUseJsonb()
    {
        var contentColumn = _context.Model.FindEntityType(typeof(LessonVersion))!
            .FindProperty(nameof(LessonVersion.ContentJson))!;
        var payloadColumn = _context.Model.FindEntityType(typeof(ProgressEvent))!
            .FindProperty(nameof(ProgressEvent.PayloadJson))!;

        Assert.Equal("jsonb", contentColumn.GetColumnType());
        Assert.Equal("jsonb", payloadColumn.GetColumnType());
    }

    [Fact]
    public void DeletingAParentCascadesToChildren()
    {
        var childToParentForeignKey = _context.Model.FindEntityType(typeof(ChildProfile))!
            .GetForeignKeys()
            .Single(foreignKey => foreignKey.PrincipalEntityType.ClrType == typeof(ParentAccount));

        Assert.Equal(DeleteBehavior.Cascade, childToParentForeignKey.DeleteBehavior);
    }

    [Fact]
    public void ColumnsAreSnakeCase()
    {
        var receivedAtColumn = _context.Model.FindEntityType(typeof(ProgressEvent))!
            .FindProperty(nameof(ProgressEvent.ReceivedAt))!;

        Assert.Equal("received_at", receivedAtColumn.GetColumnName());
    }
}
