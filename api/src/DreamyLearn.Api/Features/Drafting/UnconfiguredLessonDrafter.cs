namespace DreamyLearn.Api.Features.Drafting;

// The provider key is not provisioned yet; until then the endpoint answers 503.
public sealed class UnconfiguredLessonDrafter : ILessonDrafter
{
    public Task<string> DraftAsync(DraftRequest request, CancellationToken cancellationToken) =>
        throw new DraftingNotConfiguredException();
}

public sealed class DraftingNotConfiguredException : InvalidOperationException
{
    public DraftingNotConfiguredException()
        : base("AI drafting is not configured.")
    {
    }
}
