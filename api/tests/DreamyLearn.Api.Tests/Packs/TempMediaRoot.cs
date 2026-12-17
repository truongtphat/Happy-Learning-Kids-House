namespace DreamyLearn.Api.Tests.Packs;

public sealed class TempMediaRoot : IDisposable
{
    public TempMediaRoot()
    {
        Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(), "dreamylearn-pack-tests", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(Path);
    }

    public string Path { get; }

    public void Dispose()
    {
        if (Directory.Exists(Path))
        {
            Directory.Delete(Path, recursive: true);
        }
    }
}
