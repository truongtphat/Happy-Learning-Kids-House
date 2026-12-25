using System.Text.Json.Serialization;

namespace DreamyLearn.Api.Features.AiAccess;

// Unknown fields are refused, so nobody can slip in a role, a state or somebody's id.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record AccessRequest(string? Name, string? Email, string? Password, string? Reason, IReadOnlyList<string>? Areas, string? TermsVersion);

public sealed record AccessRequestInfo(bool IsOpen, string TermsVersion);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ApproveRequest(string? CheckWord, IReadOnlyList<string>? Areas);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record DeclineRequest(string? Note);

// What is left out stays as it is.
[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record ChangePersonRequest(IReadOnlyList<string>? Areas, bool? Paused);

public sealed record PersonResponse(
    Guid Id,
    string? Name,
    string? Email,
    string Role,
    string? AccessState,
    IReadOnlyList<string> Areas,
    string? Reason,
    string? Note,
    DateTimeOffset? RequestedAt,
    DateTimeOffset? DecidedAt);

public sealed record PasswordLinkResponse(string Code, DateTimeOffset ExpiresAt);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record PasswordResetRequest(string? Code, string? Password);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record NewGuestRequest(string? Name, IReadOnlyList<string>? Areas, int? Days, bool? AcceptedTerms);

// The only answer that ever holds the key.
public sealed record NewGuestResponse(Guid Id, string Key, DateTimeOffset ExpiresAt);

public sealed record GuestResponse(
    Guid Id,
    string? Name,
    IReadOnlyList<string> Areas,
    DateTimeOffset CreatedAt,
    DateTimeOffset ExpiresAt,
    DateTimeOffset? LastUsedAt,
    DateTimeOffset? EndedAt);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record AiSettingsRequest(bool? AccessOn, bool? RequestsOn);

public sealed record AiSettingsResponse(bool AccessOn, bool RequestsOn);

public sealed record SecurityEventResponse(DateTimeOffset At, string Kind, Guid? StaffId, Guid? ById, string? Detail);

public static class AiAccessErrors
{
    public const string RequestsClosed = "requests_closed";
    public const string TooManyWaiting = "too_many_waiting";
    public const string InvalidName = "invalid_name";
    public const string InvalidReason = "invalid_reason";
    public const string InvalidNote = "invalid_note";
    public const string InvalidAreas = "invalid_areas";
    public const string InvalidDuration = "invalid_duration";
    public const string TermsRequired = "terms_required";
    public const string NothingToChange = "nothing_to_change";
    public const string WrongCheckWord = "wrong_check_word";
    public const string NotWaiting = "not_waiting";
    public const string NotApproved = "not_approved";
    public const string ContributorsOnly = "contributors_only";
    public const string LinkNotValid = "link_not_valid";
    public const string NotFound = "not_found";
}
