namespace DreamyLearn.Api.Features.Drafting;

// Returns the model's raw text; DraftResponseParser checks it before the editor sees anything.
public interface ILessonDrafter
{
    Task<string> DraftAsync(DraftRequest request, CancellationToken cancellationToken);
}
