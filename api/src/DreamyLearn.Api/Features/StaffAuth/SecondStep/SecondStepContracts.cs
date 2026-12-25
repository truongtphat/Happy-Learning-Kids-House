namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

public sealed record SecondStepRequest(string? Ticket, string? Code, bool RememberComputer);

// Without a ticket the signed-in person is meant.
public sealed record SecondStepSetupRequest(string? Ticket);

public sealed record SecondStepSetupResponse(string Secret, string Address);

public sealed record SecondStepConfirmRequest(string? Ticket, string? Code);

public sealed record SecondStepConfirmResponse(string AccessToken, int ExpiresInSeconds, IReadOnlyList<string> RecoveryCodes);

public sealed record SecondStepStatusResponse(bool IsAvailable, bool IsRequired, bool IsSetUp, int RecoveryCodesLeft);

public sealed record ConfirmPasswordRequest(string? Password);
