namespace DreamyLearn.Api.Features.Media;

/// <summary>Content names a picture by its file; the storage knows it by its key.</summary>
public static class PictureFiles
{
    private const string Folder = "media/image";

    public static string KeyOf(string name) => $"{Folder}/{name}";

    public static string NameOf(string key) => key[(Folder.Length + 1)..];
}
