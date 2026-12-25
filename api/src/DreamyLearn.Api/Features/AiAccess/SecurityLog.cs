using DreamyLearn.Api.Data;
using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.AiAccess;

public static class SecurityEvents
{
    public const string AccessRequested = "access_requested";
    public const string RequestForExistingAccount = "request_for_existing_account";
    public const string CheckWordWrong = "check_word_wrong";
    public const string AccessApproved = "access_approved";
    public const string AccessDeclined = "access_declined";
    public const string AreasChanged = "areas_changed";
    public const string AccessPaused = "access_paused";
    public const string AccessResumed = "access_resumed";
    public const string PasswordLinkMade = "password_link_made";
    public const string PasswordReset = "password_reset";
    public const string GuestAdded = "guest_added";
    public const string GuestEnded = "guest_ended";
    public const string AiToolConnected = "ai_tool_connected";
    public const string AiToolDisconnected = "ai_tool_disconnected";
    public const string AiToolPaused = "ai_tool_paused";
    public const string SettingsChanged = "settings_changed";
    public const string AdminSignedIn = "admin_signed_in";
    public const string SecondStepSetUp = "second_step_set_up";
    public const string SecondStepWrong = "second_step_wrong";
    public const string SecondStepReset = "second_step_reset";
}

public static class SecurityLog
{
    // Saved together with the change it describes. `detail` takes our own codes only, never what somebody typed.
    public static void Add(DreamyLearnDbContext db, string kind, DateTimeOffset at, Guid? staffId = null, Guid? byId = null, string? detail = null) =>
        db.SecurityEvents.Add(new SecurityEvent
        {
            Id = Guid.CreateVersion7(at),
            At = at,
            Kind = kind,
            StaffId = staffId,
            ById = byId,
            Detail = detail,
        });
}
