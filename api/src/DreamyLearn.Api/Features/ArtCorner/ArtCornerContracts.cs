namespace DreamyLearn.Api.Features.ArtCorner;

public sealed record ArtName(string En, string Vi);

public sealed record CrayonBox(string Id, ArtName Name, IReadOnlyList<string> Colors, bool Shown);

public sealed record ColoringPictureResponse(Guid Id, ArtName Name, string Theme, Guid MediaId, bool Shown);

public sealed record ArtCornerResponse(
    IReadOnlyList<ColoringPictureResponse> Pictures,
    IReadOnlyList<CrayonBox> Boxes,
    IReadOnlyList<int> Sizes,
    DateTimeOffset? PublishedAt,
    bool HasUnpublishedChanges,
    ArtCornerFile? Published);

public sealed record AddColoringPictureRequest(Guid MediaId, ArtName? Name, string? Theme);

// What is left out stays as it is.
public sealed record ChangeColoringPictureRequest(ArtName? Name, string? Theme, bool? Shown, Guid? MediaId);

public sealed record ColoringPictureOrderRequest(IReadOnlyList<Guid>? Ids);

public sealed record ArtKitRequest(IReadOnlyList<CrayonBox>? Boxes, IReadOnlyList<int>? Sizes);

// The published art-corner.json, as packages/lesson-schema/src/art-corner.ts describes it. It has only what children may see.
public sealed record ArtCornerFile(
    int SchemaVersion,
    IReadOnlyList<PublishedPicture> Pictures,
    IReadOnlyList<PublishedCrayonBox> Boxes,
    IReadOnlyList<int> Sizes);

public sealed record PublishedPicture(string Id, ArtName Name, string Theme, string Image);

public sealed record PublishedCrayonBox(string Id, ArtName Name, IReadOnlyList<string> Colors);
