namespace DreamyLearn.Api.Features.Packs;

public static class PackErrorCodes
{
    public const string MissingMedia = "missing_media";
    public const string PackTooLarge = "pack_too_large";
    public const string PackExists = "pack_exists";
    public const string InvalidFileName = "invalid_file_name";
}

public sealed class PackBuildException(string code, int statusCode, IReadOnlyList<string>? missingMedia = null)
    : Exception(code)
{
    public string Code { get; } = code;

    public int StatusCode { get; } = statusCode;

    public IReadOnlyList<string> MissingMedia { get; } = missingMedia ?? [];
}
