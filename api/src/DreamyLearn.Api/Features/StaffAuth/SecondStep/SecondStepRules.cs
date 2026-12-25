using DreamyLearn.Api.Data.Entities;

namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

public static class SecondStepRules
{
    public const string EnterCode = "code";
    public const string SetUp = "setup";

    // Those who can publish to children or let people in.
    public static bool IsMissing(StaffRole role, bool isSetUp, bool isRequired) =>
        isRequired && !isSetUp && (role is StaffRole.Admin or StaffRole.Reviewer);

    // What is left after the right password; null: signed in.
    public static string? NextAfterPassword(StaffRole role, bool isSetUp, bool isKnownComputer, bool isRequired)
    {
        if (isSetUp)
        {
            return isKnownComputer ? null : EnterCode;
        }

        return IsMissing(role, isSetUp, isRequired) ? SetUp : null;
    }
}
