using System.Security.Cryptography;

namespace DreamyLearn.Api.Features.AiAccess;

// Two words that the person tells the admin outside the app: whoever asks must be who the admin talks to.
public static class CheckWord
{
    public const int MaxMisses = 5;

    // Easy to say and hear, and no two alike.
    private static readonly string[] _words =
    [
        "apple", "balloon", "basket", "bridge", "butter", "candle", "carpet", "castle",
        "cherry", "circle", "coffee", "desert", "dragon", "engine", "falcon", "feather",
        "forest", "garden", "guitar", "hammer", "island", "jacket", "kitten", "ladder",
        "lemon", "magnet", "marble", "meadow", "mirror", "monkey", "museum", "needle",
        "orange", "paddle", "pencil", "pepper", "planet", "pocket", "potato", "puzzle",
        "rabbit", "ribbon", "rocket", "saddle", "salmon", "shadow", "silver", "spider",
        "sugar", "summer", "sunset", "ticket", "tiger", "tomato", "tractor", "tunnel",
        "turtle", "umbrella", "velvet", "violin", "walnut", "window", "winter", "zebra",
    ];

    public static string Create() => $"{Pick()} {Pick()}";

    public static bool Matches(string expected, string? typed) =>
        typed is not null
        && string.Join(' ', typed.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
            .Equals(expected, StringComparison.OrdinalIgnoreCase);

    private static string Pick() => _words[RandomNumberGenerator.GetInt32(_words.Length)];
}
