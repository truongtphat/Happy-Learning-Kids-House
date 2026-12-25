namespace DreamyLearn.Api.Tests.Integration;

public static class UniqueText
{
    /// <summary>For names and titles. A plain id sometimes has so many digits in a row that it is refused as a possible phone number.</summary>
    public static string Letters() =>
        string.Concat(Guid.NewGuid().ToString("N").Select(letter => char.IsDigit(letter) ? (char)(letter - '0' + 'g') : letter));
}
