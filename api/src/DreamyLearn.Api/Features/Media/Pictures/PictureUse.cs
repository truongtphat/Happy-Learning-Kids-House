namespace DreamyLearn.Api.Features.Media.Pictures;

public enum PictureUse
{
    Lesson,
    Coloring,
    Background,
    Friend,
}

/// <param name="Side">The longer side, in points. Larger pictures are made smaller.</param>
/// <param name="Bytes">The largest stored file. The first quality that fits is taken.</param>
/// <param name="Qualities">From good to acceptable.</param>
public sealed record PictureLimits(int Side, int Bytes, IReadOnlyList<int> Qualities)
{
    // The same as in the Studio: prepare-picture.ts for scenes, line-picture.ts for coloring; docs/03-content/mvp-lesson-outline.md for lessons.
    public static PictureLimits Of(PictureUse use) => use switch
    {
        PictureUse.Lesson => new(512, 40 * 1024, [85, 75, 65]),
        PictureUse.Coloring => new(LineArt.PaperSize, 100 * 1024, [90, 75]),
        PictureUse.Background => new(1600, 120 * 1024, [85, 75, 65]),
        PictureUse.Friend => new(512, 25 * 1024, [85, 75, 65]),
        _ => throw new ArgumentOutOfRangeException(nameof(use), use, null),
    };
}
