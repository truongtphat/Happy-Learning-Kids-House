namespace DreamyLearn.Api.Features.StaffAuth.SecondStep;

public sealed class SecondStepOptions
{
    public const string SectionName = "SecondStep";

    // 32 random bytes as base64. Encrypts the secrets in the database, so a copied database is not enough.
    public string Key { get; set; } = string.Empty;
    // Admins and reviewers cannot sign in without a second step. Always so outside development.
    public bool Required { get; set; }
}
