using System.Security.Claims;
using DreamyLearn.Api.Data.Entities;
using DreamyLearn.Api.Features.AiAccess;
using DreamyLearn.Api.Features.AiSignIn;
using DreamyLearn.Api.Features.Auth;
using OpenIddict.Abstractions;

namespace DreamyLearn.Api.Features.Mcp;

/// <param name="Client">The name of the AI tool: from the connection, or for guests what the tool says.</param>
/// <param name="ConnectionId">What is paused after too many refused calls.</param>
public sealed record McpCaller(Guid StaffId, StaffRole Role, IReadOnlyList<string> Areas, string Client, Guid ConnectionId)
{
    public const string UnknownClient = "unknown";

    /// <summary>Who calls now, read from the database. Without any area when the access has ended.</summary>
    public static async Task<McpCaller> FindAsync(
        ClaimsPrincipal? user,
        string? saidName,
        AiAccessCheck access,
        CancellationToken cancellationToken)
    {
        if (user is null || !Guid.TryParse(user.GetClaim(OpenIddictConstants.Claims.Subject), out var staffId))
        {
            throw new InvalidOperationException("The address of the MCP server must require a signed-in caller.");
        }

        var person = await access.FindPersonAsync(user, cancellationToken);
        var isGuest = user.FindStaffRole() == StaffRole.Guest;
        return new McpCaller(
            staffId,
            person?.Role ?? StaffRole.Guest,
            person?.Areas ?? [],
            isGuest ? CleanName(saidName) : KnownAiTools.Find(user.GetClaim(OpenIddictConstants.Claims.ClientId))?.Name ?? UnknownClient,
            Guid.TryParse(user.GetAuthorizationId(), out var connectionId) ? connectionId : staffId);
    }

    public bool MayUse(McpTool tool) => tool.IsForEveryArea ? Areas.Count > 0 : tool.Areas.Any(Areas.Contains);

    // It ends up in tables and files, so only plain characters.
    private static string CleanName(string? name)
    {
        var clean = new string((name ?? string.Empty)
            .Where(character => char.IsAsciiLetterOrDigit(character) || character is ' ' or '.' or '-' or '_')
            .Take(LessonVersion.MaxToolNameLength)
            .ToArray()).Trim(' ', '-', '.');
        return clean.Length == 0 ? UnknownClient : clean;
    }
}
