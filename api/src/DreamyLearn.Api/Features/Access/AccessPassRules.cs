using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.Access;

public sealed record DeviceRenewal(Guid Id, DateTimeOffset CreatedAt, DateTimeOffset EndsAt);

public static class AccessPassRules
{
    public const int MaxDays = 366;
    // A renewal is chosen as "the end of a day", so 7 days can reach the end of the 8th calendar day.
    public const int MaxRenewalDays = 8;

    private static readonly TimeSpan _clockTolerance = TimeSpan.FromMinutes(5);

    public static bool IsValidEnd(DateTimeOffset endsAt, DateTimeOffset now) =>
        endsAt > now && endsAt <= now.AddDays(MaxDays);

    // Opening a pass ends the earlier ones, so of those left the latest end counts:
    // a renewal on a device can extend an adult's pass but never shorten it.
    public static AccessPass? Current(IEnumerable<AccessPass> passes) =>
        passes.Where(pass => pass.EndedAt is null).MaxBy(pass => pass.EndsAt);

    public static bool IsValidRenewal(DeviceRenewal renewal, DateTimeOffset now) =>
        renewal.Id != Guid.Empty
        && renewal.CreatedAt <= now + _clockTolerance
        && renewal.EndsAt > renewal.CreatedAt
        && renewal.EndsAt <= renewal.CreatedAt.AddDays(MaxRenewalDays);

    // An adult who opened or ended access after the renewal has the last word, even if the device was offline.
    public static bool IsOverruled(DeviceRenewal renewal, IEnumerable<AccessPass> passes) =>
        passes.Any(pass => pass.EndedAt > renewal.CreatedAt || (!pass.RenewedOnDevice && pass.CreatedAt > renewal.CreatedAt));
}
