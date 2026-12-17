using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.StaffAuth;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;

namespace DreamyLearn.Api.Features.Voices;

public static class VoiceEndpoints
{
    private const string MediaPublicHostKey = "Media:PublicHost";
    private const string NotFoundCode = "not_found";
    private const string VoiceExistsCode = "voice_exists";

    public static IEndpointRouteBuilder MapVoiceEndpoints(this IEndpointRouteBuilder endpoints)
    {
        var group = endpoints.MapGroup("/staff/voices")
            .WithTags("Staff Voices")
            .RequireAuthorization(StaffPolicies.StaffOnly);

        group.MapGet("", ListVoices)
            .WithName("ListStaffVoices")
            .Produces<IReadOnlyList<VoiceResponse>>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden);
        group.MapPost("", CreateVoice)
            .WithName("CreateStaffVoice")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .Produces<VoiceResponse>(StatusCodes.Status201Created)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapPut("/{id:guid}", UpdateVoice)
            .WithName("UpdateStaffVoice")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .Produces<VoiceResponse>(StatusCodes.Status200OK)
            .ProducesProblem(StatusCodes.Status400BadRequest)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound)
            .ProducesProblem(StatusCodes.Status409Conflict);
        group.MapDelete("/{id:guid}", DeactivateVoice)
            .WithName("DeactivateStaffVoice")
            .RequireAuthorization(StaffPolicies.StaffAdmin)
            .Produces(StatusCodes.Status204NoContent)
            .ProducesProblem(StatusCodes.Status401Unauthorized)
            .ProducesProblem(StatusCodes.Status403Forbidden)
            .ProducesProblem(StatusCodes.Status404NotFound);

        return endpoints;
    }

    private static async Task<Ok<List<VoiceResponse>>> ListVoices(
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var voices = await db.Voices
            .AsNoTracking()
            .OrderBy(voice => voice.Locale)
            .ThenBy(voice => voice.Name)
            .ToListAsync(cancellationToken);

        return TypedResults.Ok(voices.Select(ToResponse).ToList());
    }

    private static async Task<IResult> CreateVoice(
        VoiceRequest request,
        IConfiguration configuration,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = VoiceRequestValidator.Validate(request, SampleHostCheck(configuration));
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var name = request.Name!.Trim();
        if (await NameTakenAsync(db, request.Locale!, name, null, cancellationToken))
        {
            return Problem(StatusCodes.Status409Conflict, "Voice already exists.", VoiceExistsCode);
        }

        var voice = ToEntity(Guid.CreateVersion7(), request, name);
        db.Voices.Add(voice);
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Created($"/staff/voices/{voice.Id}", ToResponse(voice));
    }

    private static async Task<IResult> UpdateVoice(
        Guid id,
        VoiceRequest request,
        IConfiguration configuration,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var errors = VoiceRequestValidator.Validate(request, SampleHostCheck(configuration));
        if (errors.Count > 0)
        {
            return InvalidRequest(errors);
        }

        var voice = await db.Voices.FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (voice is null)
        {
            return Problem(StatusCodes.Status404NotFound, "Voice not found.", NotFoundCode);
        }

        var name = request.Name!.Trim();
        if (await NameTakenAsync(db, request.Locale!, name, id, cancellationToken))
        {
            return Problem(StatusCodes.Status409Conflict, "Voice already exists.", VoiceExistsCode);
        }

        var updated = ToEntity(id, request, name);
        voice.Name = updated.Name;
        voice.Locale = updated.Locale;
        voice.Accent = updated.Accent;
        voice.Kind = updated.Kind;
        voice.TtsProviderVoice = updated.TtsProviderVoice;
        voice.SampleUrl = updated.SampleUrl;
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.Ok(ToResponse(voice));
    }

    // Soft delete: lessons and child profiles may still reference the voice.
    private static async Task<IResult> DeactivateVoice(
        Guid id,
        DreamyLearnDbContext db,
        CancellationToken cancellationToken)
    {
        var voice = await db.Voices.FirstOrDefaultAsync(candidate => candidate.Id == id, cancellationToken);
        if (voice is null)
        {
            return Problem(StatusCodes.Status404NotFound, "Voice not found.", NotFoundCode);
        }

        voice.Active = false;
        await db.SaveChangesAsync(cancellationToken);

        return TypedResults.NoContent();
    }

    // The sample host comes from configuration; when it is unset every sample URL is refused.
    private static Func<Uri, bool> SampleHostCheck(IConfiguration configuration)
    {
        var allowedHost = configuration[MediaPublicHostKey];
        return uri => !string.IsNullOrEmpty(allowedHost)
            && string.Equals(uri.Host, allowedHost, StringComparison.OrdinalIgnoreCase);
    }

    private static Task<bool> NameTakenAsync(
        DreamyLearnDbContext db,
        string locale,
        string name,
        Guid? exceptId,
        CancellationToken cancellationToken) =>
        db.Voices.AnyAsync(
            voice => voice.Locale == locale && voice.Name == name && voice.Id != exceptId,
            cancellationToken);

    private static Voice ToEntity(Guid id, VoiceRequest request, string name)
    {
        var kind = request.Kind == VoiceRequestValidator.ToWireName(VoiceKind.Tts) ? VoiceKind.Tts : VoiceKind.Human;
        return new Voice
        {
            Id = id,
            Name = name,
            Locale = request.Locale!,
            Accent = request.Accent?.Trim(),
            Kind = kind,
            TtsProviderVoice = request.TtsProviderVoice?.Trim(),
            SampleUrl = request.SampleUrl,
            Active = true,
        };
    }

    private static VoiceResponse ToResponse(Voice voice) =>
        new(
            voice.Id,
            voice.Name,
            voice.Locale,
            voice.Accent,
            VoiceRequestValidator.ToWireName(voice.Kind),
            voice.TtsProviderVoice,
            voice.SampleUrl,
            voice.Active);

    private static ProblemHttpResult InvalidRequest(IReadOnlyList<string> errors) =>
        TypedResults.Problem(
            title: "Invalid request.",
            statusCode: StatusCodes.Status400BadRequest,
            extensions: new Dictionary<string, object?> { ["errors"] = errors });

    private static ProblemHttpResult Problem(int statusCode, string title, string errorCode) =>
        TypedResults.Problem(
            title: title,
            statusCode: statusCode,
            extensions: new Dictionary<string, object?> { ["errors"] = new[] { errorCode } });
}
