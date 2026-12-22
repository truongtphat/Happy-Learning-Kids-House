namespace DreamyLearn.Api.Features.Access;

public sealed record OpenPassRequest(DateTimeOffset? EndsAt, string? Password);

public sealed record AccessPassResponse(DateTimeOffset? EndsAt, bool Active, bool RenewedOnDevice);

// What a playing device needs to lock and unlock while offline.
public sealed record ChildAccess(DateTimeOffset? EndsAt, DateTimeOffset ServerTime, string? GrownUpPinHash, int DailyLimitMinutes);

public sealed record LinkCodeResponse(string Code, DateTimeOffset ExpiresAt);

public sealed record LinkedDeviceResponse(Guid Id, string DeviceKind, DateTimeOffset LinkedAt, DateTimeOffset LastSeenAt);

public sealed record LinkDeviceRequest(string? Code, string? DeviceKind);

public sealed record DeviceChildResponse(Guid ChildId, string Nickname, string AvatarId, ChildAccess Access);

public sealed record SetGrownUpPinRequest(string? Pin, string? Password);

public sealed record GrownUpPinResponse(bool IsSet);
