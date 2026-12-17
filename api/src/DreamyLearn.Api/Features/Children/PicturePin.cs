namespace DreamyLearn.Api.Features.Children;

public static class PicturePin
{
    public const int PictureCount = 3;

    public static readonly IReadOnlyList<string> Pictures =
        ["sun", "moon", "star", "cloud", "tree", "fish", "bird", "flower"];

    public static bool Validate(string[]? pictures) =>
        pictures is { Length: PictureCount } && pictures.All(picture => picture is not null && Pictures.Contains(picture));

    public static string Normalize(string[] pictures) => string.Join('-', pictures);
}
