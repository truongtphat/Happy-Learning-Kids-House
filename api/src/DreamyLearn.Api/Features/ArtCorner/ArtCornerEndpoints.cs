using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.Hardening;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.ArtCorner;

public static class ArtCornerEndpoints
{
    private const string NotFoundCode = "not_found";
    private const string VersionConflictCode = "version_conflict";

    public static IEndpointRouteBuilder MapArtCornerEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/art-corner")
            .WithTags("Staff Art Corner")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .AddEndpointFilter(RefuseLostRaceAsync)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status409Conflict);

        group.MapGet("", GetArtCorner).WithName("GetArtCorner").Produces<ArtCornerResponse>();
        group.MapPost("/pictures", AddPicture).WithName("AddColoringPicture")
            .Produces<ColoringPictureResponse>(StatusCodes.Status201Created);
        group.MapPatch("/pictures/{id:guid}", ChangePicture).WithName("ChangeColoringPicture")
            .Produces<ColoringPictureResponse>()
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPut("/pictures/order", OrderPictures).WithName("OrderColoringPictures")
            .Produces(StatusCodes.Status204NoContent);
        group.MapDelete("/pictures/{id:guid}", RemovePicture).WithName("RemoveColoringPicture")
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status404NotFound);
        group.MapPut("/kit", SaveKit).WithName("SaveArtKit").Produces(StatusCodes.Status204NoContent);
        group.MapPost("/publish", Publish).WithName("PublishArtCorner").Produces<ArtCornerResponse>();

        return endpoints;
    }

    // Two people saving at the same moment: the second one is told, instead of overwriting the first.
    private static async ValueTask<object?> RefuseLostRaceAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        try
        {
            return await next(context);
        }
        catch (DbUpdateException exception) when (exception is DbUpdateConcurrencyException || UniqueViolation.IsUniqueViolation(exception))
        {
            return ApiProblem.Create(StatusCodes.Status409Conflict, "The Art corner was changed a moment ago.", VersionConflictCode);
        }
    }

    private static async Task<Ok<ArtCornerResponse>> GetArtCorner(DreamyLearnDbContext db, CancellationToken cancellationToken) =>
        TypedResults.Ok(ToResponse(await ArtCornerStore.ReadAsync(db, cancellationToken)));

    private static async Task<IResult> AddPicture(AddColoringPictureRequest request, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var name = Trim(request.Name);
        var errors = ArtCornerRules.CheckPicture(name, request.Theme, shown: false);
        if (await CheckMediaAsync(db, request.MediaId, cancellationToken) is { } mediaError)
        {
            errors.Add(mediaError);
        }

        if (await db.ColoringPages.CountAsync(cancellationToken) >= ArtCornerRules.MaxPictures)
        {
            errors.Add(ArtCornerRules.TooManyPictures);
        }

        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var last = await db.ColoringPages.MaxAsync(page => (int?)page.Sort, cancellationToken);
        var added = new ColoringPage
        {
            Id = Guid.CreateVersion7(),
            NameJson = ArtCornerJson.Write(name),
            Theme = request.Theme!,
            MediaId = request.MediaId,
            Shown = false,
            Sort = (last ?? 0) + 1,
            UpdatedAt = DateTimeOffset.UtcNow,
        };
        db.ColoringPages.Add(added);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Created((string?)null, ToResponse(added));
    }

    private static async Task<IResult> ChangePicture(
        Guid id,
        ChangeColoringPictureRequest request,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var page = await db.ColoringPages.FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (page is null)
        {
            return PictureNotFound();
        }

        var name = request.Name is null ? ArtCornerJson.Read<ArtName>(page.NameJson) : Trim(request.Name);
        var theme = request.Theme ?? page.Theme;
        var shown = request.Shown ?? page.Shown;
        var errors = ArtCornerRules.CheckPicture(name, theme, shown);
        if (request.MediaId is { } mediaId && await CheckMediaAsync(db, mediaId, cancellationToken) is { } mediaError)
        {
            errors.Add(mediaError);
        }

        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        page.NameJson = ArtCornerJson.Write(name);
        page.Theme = theme;
        page.Shown = shown;
        page.MediaId = request.MediaId ?? page.MediaId;
        page.UpdatedAt = DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Ok(ToResponse(page));
    }

    private static async Task<IResult> OrderPictures(ColoringPictureOrderRequest request, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var ids = request.Ids ?? [];
        var pages = await db.ColoringPages.ToDictionaryAsync(page => page.Id, cancellationToken);
        if (ids.Count != pages.Count || !pages.Keys.ToHashSet().SetEquals(ids))
        {
            return ApiProblem.BadRequest(ArtCornerRules.OrderMismatch);
        }

        for (var place = 0; place < ids.Count; place++)
        {
            pages[ids[place]].Sort = place + 1;
        }

        await db.SaveChangesAsync(cancellationToken);
        return TypedResults.NoContent();
    }

    // The media file stays: a published Art corner or another picture may use it.
    private static async Task<IResult> RemovePicture(Guid id, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var removed = await db.ColoringPages.Where(page => page.Id == id).ExecuteDeleteAsync(cancellationToken);
        return removed == 0 ? PictureNotFound() : TypedResults.NoContent();
    }

    private static async Task<IResult> SaveKit(ArtKitRequest request, DreamyLearnDbContext db, CancellationToken cancellationToken)
    {
        var boxes = (request.Boxes ?? []).Select(box => box with { Name = Trim(box.Name), Colors = box.Colors ?? [] }).ToList();
        var sizes = request.Sizes ?? [];
        var errors = ArtCornerRules.CheckKit(boxes, sizes);
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        await SaveKitAsync(db, boxes, sizes, cancellationToken);
        return TypedResults.NoContent();
    }

    public static async Task SaveKitAsync(
        DreamyLearnDbContext db,
        IReadOnlyList<CrayonBox> boxes,
        IReadOnlyList<int> sizes,
        CancellationToken cancellationToken)
    {
        var now = DateTimeOffset.UtcNow;
        var boxesJson = ArtCornerJson.Write(boxes);
        var sizesJson = ArtCornerJson.Write(sizes);
        var kit = await db.ArtKits.SingleOrDefaultAsync(cancellationToken);
        if (kit is null)
        {
            db.ArtKits.Add(new ArtKit { Id = ArtKit.OnlyId, BoxesJson = boxesJson, SizesJson = sizesJson, UpdatedAt = now });
        }
        else
        {
            (kit.BoxesJson, kit.SizesJson, kit.UpdatedAt) = (boxesJson, sizesJson, now);
        }

        await db.SaveChangesAsync(cancellationToken);
    }

    private static async Task<IResult> Publish(DreamyLearnDbContext db, ArtCornerPublisher publisher, CancellationToken cancellationToken)
    {
        var stored = await ArtCornerStore.ReadAsync(db, cancellationToken);
        if (!stored.Boxes.Any(ArtCornerRules.IsVisible))
        {
            return ApiProblem.BadRequest(ArtCornerRules.NoVisibleBox);
        }

        await publisher.PublishAsync(stored, cancellationToken);
        return TypedResults.Ok(ToResponse(stored));
    }

    private static async Task<string?> CheckMediaAsync(DreamyLearnDbContext db, Guid mediaId, CancellationToken cancellationToken) =>
        ArtCornerRules.CheckMedia(await db.MediaAssets.AsNoTracking().FirstOrDefaultAsync(asset => asset.Id == mediaId, cancellationToken));

    private static ArtCornerResponse ToResponse(StoredArtCorner stored) => new(
        stored.Pictures.Select(picture => ToResponse(picture.Page)).ToList(),
        stored.Boxes,
        stored.Sizes,
        stored.Kit?.PublishedAt,
        stored.Kit?.PublishedJson != ArtCornerJson.Write(ArtCornerStore.ToFile(stored)),
        stored.Kit?.PublishedJson is { } published ? ArtCornerJson.Read<ArtCornerFile>(published) : null);

    private static ColoringPictureResponse ToResponse(ColoringPage page) =>
        new(page.Id, ArtCornerJson.Read<ArtName>(page.NameJson), page.Theme, page.MediaId, page.Shown);

    private static ArtName Trim(ArtName? name) => new(name?.En?.Trim() ?? string.Empty, name?.Vi?.Trim() ?? string.Empty);

    private static ProblemHttpResult PictureNotFound() =>
        ApiProblem.Create(StatusCodes.Status404NotFound, "Picture not found.", NotFoundCode);

    private static ProblemHttpResult InvalidRequest(IReadOnlyList<string> errors) =>
        TypedResults.Problem(
            title: "Invalid request.",
            statusCode: StatusCodes.Status400BadRequest,
            extensions: new Dictionary<string, object?> { ["errors"] = errors });
}
