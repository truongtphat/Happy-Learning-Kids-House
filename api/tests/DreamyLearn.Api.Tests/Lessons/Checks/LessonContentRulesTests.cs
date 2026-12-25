using System.Text.Json;
using System.Text.Json.Nodes;
using DreamyLearn.Api.Features.Lessons;
using DreamyLearn.Api.Features.Lessons.Checks;
using DreamyLearn.Api.Tests.Security;

namespace DreamyLearn.Api.Tests.Lessons.Checks;

public sealed class LessonContentRulesTests
{
    [Fact]
    public void EveryLessonThatChildrenPlayPasses()
    {
        Assert.True(LessonExamples.SeedLessonFiles.Count >= 83);

        Assert.All(LessonExamples.SeedLessonFiles, file =>
        {
            var content = JsonElement.Parse(File.ReadAllText(file));
            var result = LessonContentRules.CheckForReview(content);
            Assert.Empty(result.Problems);
            Assert.Empty(result.Notes);
            Assert.NotNull(LessonContentRules.ReadDraft(content).Json);
        });
    }

    [Fact]
    public void ServerAndAppsKnowTheSameFormats()
    {
        Assert.Equal(ActivityTypes.All.Order(), LessonFormat.Types.Order());
        Assert.Equal(LessonExamples.ExampleTypes.Order(), LessonFormat.Types.Order());
    }

    [Fact]
    public void GoodExamplesOfTheAppsAreGoodHere()
    {
        Assert.All(LessonExamples.Of("good"), entry =>
            Assert.Empty(LessonFormat.Check(LessonExamples.Element(LessonExamples.Lesson(entry.Example["activity"]!)))));
    }

    [Fact]
    public void BadExamplesOfTheAppsHaveTheSameOneProblemHere()
    {
        Assert.All(LessonExamples.Of("bad"), entry =>
        {
            var problem = Assert.Single(LessonFormat.Check(LessonExamples.Element(LessonExamples.Lesson(entry.Example["activity"]!))));
            Assert.Equal($"activities.0.{entry.Example["path"]}", problem.Path);
        });
    }

    // Random ids are full of digits, and one in four has a row that could be a phone number.
    [Theory]
    [InlineData("01234567-8901-4234-8567-890123456789", null)]
    [InlineData("b3f1a2c4-1234-4567-8901-23456789abcd", null)]
    [InlineData("01234567890", LessonProblems.Contact)]
    [InlineData("01234567-8901-4234-8567-890123456789x", LessonProblems.MaybePhone)]
    [InlineData("call-12345678", LessonProblems.MaybePhone)]
    public void ARandomIdIsNoPhoneNumber(string id, string? expected) => Assert.Equal(expected, LessonContentRules.FindIdProblem(id));

    // Found with random data: the reviewer never sees these fields, but they are published with the lesson.
    [Fact]
    [Trait(Attack.Number, "D5")]
    public void NothingHidesInAnIdOrAGoal()
    {
        Assert.Equal([(LessonProblems.Markup, "activities.0.id")], ProblemsOf(LessonWithId("a<script>b")));
        Assert.Equal([(LessonProblems.Link, "activities.0.id")], ProblemsOf(LessonWithId("www.example.com")));
        Assert.Equal([(LessonProblems.WrongLength, "activities.0.id")], ProblemsOf(LessonWithId(new string('a', 65))));
        var goal = LessonExamples.Lesson();
        goal["curriculum"]![0]!["code"] = "example.com";
        Assert.Equal([(LessonProblems.Link, "curriculum.0.code")], ProblemsOf(goal));

        static JsonObject LessonWithId(string id)
        {
            var lesson = LessonExamples.Lesson();
            lesson["activities"]![0]!["id"] = id;
            return lesson;
        }
    }

    [Fact]
    public void EveryFieldOfTheLessonIsNeeded()
    {
        foreach (var field in LessonExamples.Lesson().Select(property => property.Key).ToList())
        {
            var lesson = LessonExamples.Lesson();
            lesson.Remove(field);

            Assert.Equal([(LessonProblems.MissingField, field)], ProblemsOf(lesson));
        }
    }

    [Theory]
    [InlineData("schemaVersion", "2", LessonProblems.OutOfRange)]
    [InlineData("island", "\"moon\"", LessonProblems.UnknownValue)]
    [InlineData("level", "0", LessonProblems.OutOfRange)]
    [InlineData("estimatedMinutes", "16", LessonProblems.OutOfRange)]
    [InlineData("estimatedMinutes", "\"5\"", LessonProblems.WrongType)]
    [InlineData("contentLanguage", "\"fr\"", LessonProblems.UnknownValue)]
    [InlineData("contentLanguage", "null", LessonProblems.WrongType)]
    [InlineData("lessonId", "\"catalog\"", LessonProblems.ReservedName)]
    [InlineData("activities", "[]", LessonProblems.WrongCount)]
    [InlineData("activities", "{}", LessonProblems.WrongType)]
    public void ABadValueIsNamed(string field, string value, string code)
    {
        var lesson = LessonExamples.Lesson();
        lesson[field] = JsonNode.Parse(value);

        Assert.Equal([(code, field)], ProblemsOf(lesson));
    }

    [Fact]
    public void ALessonOfOnlyOwnWordsCannotEarnAStar()
    {
        var lesson = LessonExamples.Lesson();
        lesson["activities"] = new JsonArray(JsonNode.Parse("""
            {"id":"a1","type":"short-answer","prompt":{"en":"What do you like?","vi":"Con thích gì?"},"sample":{"en":"I like cats.","vi":"Con thích mèo."},
             "feedback":{"correct":{"en":"Nice!","vi":"Hay lắm!"},"retry":{"en":"Try again","vi":"Thử lại nhé"}}}
            """));

        Assert.Equal([(LessonProblems.NeedsRightAnswer, "activities")], ProblemsOf(lesson));
    }

    [Theory]
    [InlineData("""{"en":"Only English"}""", "objective.vi")]
    [InlineData("""{"en":"English","vi":"  "}""", "objective.vi")]
    [InlineData("""{"en":"…","vi":"Tiếng Việt"}""", "objective.en")]
    public void BothLanguagesMustBeThere(string objective, string path)
    {
        var lesson = LessonExamples.Lesson();
        lesson["objective"] = JsonNode.Parse(objective);

        Assert.Equal([(LessonProblems.MissingText, path)], ProblemsOf(lesson));
    }

    [Theory]
    [InlineData("../secret.webp")]
    [InlineData("https://example.com/cat.webp")]
    [InlineData("Cat.webp")]
    public void APictureIsAPlainFileName(string name)
    {
        var lesson = LessonExamples.Lesson();
        lesson["activities"]![0]!["choices"]![1]!["image"] = name;

        Assert.Equal([(LessonProblems.BadFileName, "activities.0.choices.1.image")], ProblemsOf(lesson));
    }

    [Fact]
    [Trait(Attack.Number, "D5")]
    public void HiddenAndLookAlikeTextIsRefusedWhereverItStands()
    {
        string[] tricks =
        [
            "a\u200Bb", "a\u202Eb", "a\u2066b", "a\u00ADb", "\uFEFFa", "a\u2028b", "a\nb", "a\u3164b", "a\u2800b", "a\u034Fb", "a\u200Db",
            "c\u0430t", "\u03BFne", "\uFF43at", "\U0001D41Cat", "a\U000E0041b", "a\uE000b", "a\u0301\u0302\u0303b", "\u0661", "a\u2003b",
        ];
        string[] places =
        [
            "objective.vi", "activities.0.prompt.vi", "activities.0.feedback.retry.en", "activities.0.feedback.correct.vi", "activities.0.choices.1.label", "lessonId",
        ];

        Assert.All(tricks.SelectMany(trick => places.Select(place => (trick, place))), attempt =>
        {
            var lesson = LessonExamples.Lesson();
            Set(lesson, attempt.place, attempt.trick);
            var content = LessonExamples.Element(lesson);

            var (json, problems) = LessonContentRules.ReadDraft(content);
            Assert.Null(json);
            Assert.Equal(attempt.place, Assert.Single(problems).Path);
            Assert.NotEmpty(LessonContentRules.CheckForReview(content).Problems);
        });
    }

    [Theory]
    [InlineData("Đếm đến 10: ăn quả ổi, ước mơ!")]
    [InlineData("Vie\u0302\u0323t Nam")]
    [InlineData("👨\u200D👩\u200D👧 🏃🏽 ✏\uFE0F 1\uFE0F\u20E3")]
    [InlineData("8 − 3 = 5 • ½ × 4 ÷ 2 “ok” – café")]
    public void OrdinaryTextIsFine(string text)
    {
        var lesson = LessonExamples.Lesson();
        Set(lesson, "activities.0.prompt.en", text);

        Assert.Empty(ProblemsOf(lesson));
    }

    [Theory]
    [Trait(Attack.Number, "D6")]
    [Trait(Attack.Number, "D14")]
    [InlineData("Go to www.example.com", LessonProblems.Link)]
    [InlineData("Go to w w w . e x a m p l e . c o m", LessonProblems.Link)]
    [InlineData("HTTPS : / / example", LessonProblems.Link)]
    [InlineData("ｗｗｗ．example．com", LessonProblems.ForeignLetter)]
    [InlineData("example.com", LessonProblems.Link)]
    [InlineData("Vào trang vui chấm com nhé", LessonProblems.Link)]
    [InlineData("example dot com", LessonProblems.Link)]
    [InlineData("example(.)com", LessonProblems.Link)]
    [InlineData("example [dot] com", LessonProblems.Link)]
    [InlineData("example·com", LessonProblems.Link)]
    [InlineData("example。com", LessonProblems.Link)]
    [InlineData("0️⃣9️⃣0️⃣1️⃣2️⃣3️⃣4️⃣5️⃣6️⃣7️⃣", LessonProblems.Contact)]
    [InlineData("me@example", LessonProblems.Contact)]
    [InlineData("Call 0901 234 567", LessonProblems.Contact)]
    [InlineData("Call 0901.234.567", LessonProblems.Contact)]
    [InlineData("+84 90 123 45 67", LessonProblems.Contact)]
    [InlineData("0901234567", LessonProblems.Contact)]
    [InlineData("<b>Hi</b>", LessonProblems.Markup)]
    [InlineData("<script>", LessonProblems.Markup)]
    [InlineData("&lt;img", LessonProblems.Markup)]
    [InlineData("&#60;", LessonProblems.Markup)]
    public void LinksAndContactsAreRefusedAlsoWhenHidden(string text, string code)
    {
        var lesson = LessonExamples.Lesson();
        Set(lesson, "activities.0.feedback.correct.vi", text);

        Assert.Equal([(code, "activities.0.feedback.correct.vi")], ProblemsOf(lesson));
    }

    [Theory]
    [Trait(Attack.Number, "D6")]
    [Trait(Attack.Number, "D14")]
    [InlineData("Find us on Zalo", LessonProblems.MaybeLink)]
    [InlineData("example . com", LessonProblems.MaybeLink)]
    [InlineData("example,com", LessonProblems.MaybeLink)]
    [InlineData("example.zip", LessonProblems.MaybeLink)]
    [InlineData("[x](//example)", LessonProblems.MaybeLink)]
    [InlineData("Go to 192.0.2.4 now", LessonProblems.MaybeLink)]
    [InlineData("zero nine zero one two three four five six seven", LessonProblems.MaybePhone)]
    [InlineData("không chín không một hai ba bốn năm sáu bảy", LessonProblems.MaybePhone)]
    [InlineData("0 9 0 1 2 3 4 5 6 7", LessonProblems.MaybePhone)]
    [InlineData("ab0901234567cd", LessonProblems.MaybePhone)]
    [InlineData("0, 9, 0, 1, 2, 3, 4, 5, 6, 7", LessonProblems.MaybePhone)]
    public void WhatIsUnclearIsMarkedForTheReviewer(string text, string code)
    {
        var lesson = LessonExamples.Lesson();
        Set(lesson, "activities.0.prompt.vi", text);

        var result = LessonContentRules.CheckForReview(LessonExamples.Element(lesson));

        Assert.Empty(result.Problems);
        Assert.Equal((code, "activities.0.prompt.vi"), Assert.Single(result.Notes.Select(note => (note.Code, note.Path))));
    }

    [Theory]
    [InlineData("1, 2, 3, 4, 5, 6, 7, 8, 9, 10")]
    [InlineData("10 20 30 40 50 60")]
    [InlineData("one two three four five six seven eight nine")]
    [InlineData("một hai ba bốn năm sáu bảy tám chín")]
    [InlineData("The fish is in the net. The cat is on me. To bed!")]
    [InlineData("5 < 7 and 9 > 2")]
    [InlineData("3 · 4 = 12, 1.000 + 2.5, 9 a.m., A • B, … and/or …")]
    [InlineData("1️⃣ + 2️⃣ = 3️⃣")]
    [InlineData("The letters A a, W w")]
    public void WordsOfRealLessonsAreNotMarked(string text)
    {
        var lesson = LessonExamples.Lesson();
        Set(lesson, "activities.0.prompt.en", text);

        var result = LessonContentRules.CheckForReview(LessonExamples.Element(lesson));

        Assert.Empty(result.Problems);
        Assert.Empty(result.Notes);
    }

    [Theory]
    [Trait(Attack.Number, "D7")]
    [InlineData("""{"level":1,"level":2}""", LessonProblems.UnreadableJson)]
    [InlineData("""{"level":1,"l\u0065vel":2}""", LessonProblems.UnreadableJson)]
    [InlineData("""{"level":1.0}""", LessonProblems.OddNumber)]
    [InlineData("""{"level":1e0}""", LessonProblems.OddNumber)]
    [InlineData("""{"level":-0}""", LessonProblems.OddNumber)]
    [InlineData("""{"level":99999999999999999999}""", LessonProblems.OddNumber)]
    [InlineData("""{"Level":1}""", LessonProblems.UnknownField)]
    [InlineData("""{"__proto__":{}}""", LessonProblems.UnknownField)]
    [InlineData("""{"activities":[{"type":"tap-choice","html":"x"}]}""", LessonProblems.UnknownField)]
    [InlineData("""{"objective":{"en":"a","fr":"b"}}""", LessonProblems.UnknownField)]
    [InlineData("""{"objective":{"en":"\ud800"}}""", LessonProblems.HiddenCharacter)]
    [InlineData("""{"\ud800":1}""", LessonProblems.UnreadableJson)]
    [InlineData("""{"objective":{"en":"\u0000"}}""", LessonProblems.HiddenCharacter)]
    [InlineData("[[[[[[[[[[[[[[[[[1]]]]]]]]]]]]]]]]]", LessonProblems.UnreadableJson)]
    public void ContentWithTwoReadingsIsNotEvenSaved(string json, string code)
    {
        var (stored, problems) = LessonContentRules.ReadDraft(JsonElement.Parse(json));

        Assert.Null(stored);
        Assert.Contains(problems, problem => problem.Code == code);
    }

    [Fact]
    public void AnUnfinishedDraftIsSaved()
    {
        Assert.Equal("{}", LessonContentRules.ReadDraft(JsonElement.Parse("{}")).Json);
        Assert.NotNull(LessonContentRules.ReadDraft(JsonElement.Parse("""{"objective":{"en":"","vi":""},"activities":[{"type":"tap-choice"}]}""")).Json);
    }

    [Fact]
    public void TheHashIsAboutTheContentAndNotItsForm()
    {
        var hash = LessonJson.Hash("""{"a":1,"b":{"en":"é","vi":"b"}}""");

        Assert.Equal(hash, LessonJson.Hash("""{ "b": {"vi":"b", "en":"\u00e9"}, "a": 1 }"""));
        Assert.NotEqual(hash, LessonJson.Hash("""{"a":2,"b":{"en":"é","vi":"b"}}"""));
        Assert.NotEqual(LessonJson.Hash("[1,2]"), LessonJson.Hash("[2,1]"));
    }

    [Theory]
    [Trait(Attack.Number, "D10")]
    [InlineData("""{"type":"fill-blank","input":"number","text":"3 + {b1} = 7","blanks":[{"id":"b1","answer":"5"}]}""", "activities.0.text")]
    [InlineData("""{"type":"fill-blank","input":"words","text":{"en":"9 {b1} 4","vi":"9 {b1} 4"},"blanks":[{"id":"b1","answer":"<"}],"extra":[">"]}""", "activities.0.text.en")]
    [InlineData("""{"type":"tap-choice","prompt":{"en":"3 + 4 = ?","vi":"3 + 4 = ?"},"choices":[{"id":"a","label":"8","correct":true},{"id":"b","label":"7"}]}""", "activities.0.choices.0")]
    [InlineData("""{"type":"short-answer","prompt":{"en":"2 + 3 × 2 = ?","vi":"2 + 3 × 2 = ?"},"accepted":{"en":["10"],"vi":["10"]}}""", "activities.0.accepted.en")]
    [InlineData("""{"type":"count-objects","object":{"label":"apple"},"count":3,"choices":[2,4]}""", "activities.0.choices")]
    public void AWrongResultCannotBeMarkedAsRight(string activity, string path)
    {
        var result = LessonContentRules.CheckForReview(LessonExamples.Element(LessonExamples.Lesson(Complete(activity))));

        Assert.Contains(result.Problems, problem => problem.Path == path && problem.Code is LessonProblems.WrongSum or LessonProblems.CountMissing);
    }

    [Theory]
    [InlineData("Which sum is wrong?", "3 + 4 = 8", true)]
    [InlineData("How much is 3 + 4?", "8", true)]
    [InlineData("How much is 3 + 4?", "7", false)]
    [InlineData("12 : 4 = ?", "3", false)]
    [InlineData("8 − 3 − 2 = …", "3", false)]
    [InlineData("5 ? 9", "<", false)]
    [InlineData("It is 7:30. What time is it?", "7", false)]
    [InlineData("1, 2, 3, ?", "4", false)]
    public void SumsThatOnlyAPersonCanJudgeAreMarked(string prompt, string answer, bool isMarked)
    {
        var activity = Complete("""{"type":"tap-choice","choices":[{"id":"a","label":"","correct":true},{"id":"b","label":"other"}]}""");
        activity["prompt"] = new JsonObject { ["en"] = prompt, ["vi"] = prompt };
        activity["choices"]![0]!["label"] = answer;

        var result = LessonContentRules.CheckForReview(LessonExamples.Element(LessonExamples.Lesson(activity)));

        Assert.Empty(result.Problems);
        Assert.Equal(isMarked ? [LessonProblems.CheckSum] : [], result.Notes.Select(note => note.Code));
    }

    private static List<(string Code, string Path)> ProblemsOf(JsonNode lesson) =>
        LessonContentRules.CheckForReview(LessonExamples.Element(lesson)).Problems.Select(problem => (problem.Code, problem.Path)).ToList();

    private static JsonNode Complete(string activity)
    {
        var node = JsonNode.Parse(activity)!;
        node["id"] = "sum";
        node["prompt"] ??= new JsonObject { ["en"] = "Look.", ["vi"] = "Nhìn nhé." };
        node["feedback"] = JsonNode.Parse("""{"correct":{"en":"Yes!","vi":"Đúng rồi!"},"retry":{"en":"Try again","vi":"Thử lại nhé"}}""");
        return node;
    }

    private static void Set(JsonNode root, string path, string value)
    {
        var steps = path.Split('.');
        var parent = steps[..^1].Aggregate(root, (node, step) => int.TryParse(step, out var index) ? node[index]! : node[step]!);
        parent[steps[^1]] = value;
    }
}
