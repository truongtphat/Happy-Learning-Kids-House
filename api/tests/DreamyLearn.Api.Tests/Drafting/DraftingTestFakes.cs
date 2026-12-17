using DreamyLearn.Api.Features.Drafting;

namespace DreamyLearn.Api.Tests.Drafting;

public sealed class FakeLessonDrafter : ILessonDrafter
{
    private int _calls;

    public string Reply { get; set; } = DraftingTestData.ValidDraft;

    public int Calls => _calls;

    public Task<string> DraftAsync(DraftRequest request, CancellationToken cancellationToken)
    {
        Interlocked.Increment(ref _calls);
        return Task.FromResult(Reply);
    }
}
