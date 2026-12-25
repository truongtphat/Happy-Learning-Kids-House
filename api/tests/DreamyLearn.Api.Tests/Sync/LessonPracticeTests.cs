using System.Text.Json;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Sync;

namespace DreamyLearn.Api.Tests.Sync;

public sealed class LessonPracticeTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 18, 12, 0, 0, TimeSpan.Zero);
    private static readonly Guid _counting = new("00000000-0000-0000-0000-000000000001");
    private static readonly Guid _letters = new("00000000-0000-0000-0000-000000000002");

    [Fact]
    public void CountsVisitsQuestionsAndFirstTries()
    {
        var sums = Assert.Single(LessonPracticeStore.SumPerLesson([
            Played(ProgressEventType.Started),
            Played(ProgressEventType.Answered, isFirstTry: true, isCorrect: true, seconds: 10),
            Played(ProgressEventType.Answered, isFirstTry: true, isCorrect: false, seconds: 20),
            Played(ProgressEventType.Answered, isFirstTry: false, isCorrect: true, seconds: 5),
            Played(ProgressEventType.Completed, seconds: 3, minute: 4),
        ]));

        Assert.Equal(new PracticeSums(_counting, Visits: 1, Seconds: 38, Questions: 2, FirstTryCorrect: 1, _now.AddMinutes(4)), sums);
    }

    [Fact]
    public void KeepsLessonsApartInAFixedOrder()
    {
        var sums = LessonPracticeStore.SumPerLesson([
            Played(ProgressEventType.Started) with { LessonId = _letters },
            Played(ProgressEventType.Started),
        ]);

        Assert.Equal([_counting, _letters], sums.Select(sum => sum.LessonId));
        Assert.All(sums, sum => Assert.Null(sum.Seconds));
    }

    [Theory]
    [InlineData("""{"seconds":0}""", 0)]
    [InlineData("""{"seconds":300}""", 300)]
    [InlineData("""{"seconds":301}""", null)]
    [InlineData("""{"seconds":-5}""", null)]
    [InlineData("""{"seconds":2.5}""", null)]
    [InlineData("""{"seconds":"40"}""", null)]
    [InlineData("""{"correct":true}""", null)]
    [InlineData("[40]", null)]
    [InlineData("null", null)]
    public void ReadsOnlyAPossibleTime(string payload, int? expected)
    {
        Assert.Equal(expected, SyncEventValidator.ReadSeconds(JsonElement.Parse(payload)));
    }

    [Theory]
    [InlineData("""{"correct":true,"attempt":1}""", true, true)]
    [InlineData("""{"correct":false,"attempt":2}""", false, false)]
    [InlineData("""{"correct":"true","attempt":"1"}""", false, false)]
    [InlineData("{}", false, false)]
    public void ReadsTheAnswer(string payload, bool isCorrect, bool isFirstTry)
    {
        Assert.Equal(isCorrect, SyncEventValidator.IsCorrect(JsonElement.Parse(payload)));
        Assert.Equal(isFirstTry, SyncEventValidator.IsFirstTry(JsonElement.Parse(payload)));
    }

    private static PracticeEvent Played(ProgressEventType type, bool isFirstTry = false, bool isCorrect = false, int? seconds = null, int minute = 0) =>
        new(_counting, type, isFirstTry, isCorrect, seconds, _now.AddMinutes(minute));
}
