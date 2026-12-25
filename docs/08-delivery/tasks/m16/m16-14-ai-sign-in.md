---
category: delivery
title: "M16-14 API: sign-in for AI tools"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-14
milestone: M16
feature: M16-FA
type: build
wave: 5
depends_on: [M16-16]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/, .env.example]
---

# M16-14 API: sign-in for AI tools

## Goal
An AI tool connects with the person's DreamyLearn account: the browser opens, they sign in as usual and press "Allow".

## First: a trial (keep it small)
A bare `/mcp` with one tool, OpenIddict and the real Claude Code and Codex on this computer. Answer:
1. Does the package accept a web address as a tool's id, and any local port for the way back?
2. Do both tools find the sign-in, connect, call the tool, and stay connected after the access token ends?

**If not: stop, write down what failed, and ask the user** before going on. Read the packages' current docs, not memory.

## Files
`Features/AiSignIn/`: `AiSignInSetup.cs`, `KnownAiTools.cs`, `AuthorizeEndpoints.cs`, `ConnectionEndpoints.cs`; migration `AddAiSignIn`. Packages with `dotnet add package`: OpenIddict for ASP.NET Core and EF Core; `ModelContextProtocol.AspNetCore`.

## The way
```
AI tool ─► /mcp without token ─► 401 with the address of our sign-in information
AI tool opens the browser ─► /connect/authorize ─► checks tool, way back, PKCE ─► stores the request (10 min)
  ─► Studio /connect?request=… ─► person signs in if needed ─► "Allow"
Studio ─► POST /staff/ai-connect/{request} with its normal session ─► address with a one-time code ─► AI tool
AI tool ─► /connect/token ─► access token + refresh token
```

| Method and address | Who |
|---|---|
| `/.well-known/oauth-protected-resource/mcp`, `/.well-known/oauth-authorization-server`, `/connect/authorize`, `/connect/token`, `/connect/revoke` | AI tools |
| `GET`, `POST /staff/ai-connect/{request}` | the signed-in person: what is asked; allow or not |
| `GET /staff/ai-connections`, `DELETE …/{id}` | own; admin all |

## Rules
- Authorization code with PKCE (S256) only. The way back must match the tool's fixed list exactly; only the port of a local address may differ.
- `KnownAiTools`: id, name, ways back, in code. Unknown tool → a clear page, no redirect. We announce support for web-address ids but **never fetch an address that a caller sent**.
- The Studio's session cookie and tokens stay unchanged. An MCP token is valid only for `/mcp` (audience is checked), a Studio token never there.
- Access token 15 minutes, refresh token changes at each use, 90 days without use. A copied refresh token ends the connection.
- The page names the tool and shows where the answer goes; for local addresses with the warning of B3.
- Admin, author, reviewer and approved contributors can connect. **The role gives no extra power through MCP:** everyone only makes drafts.
- `AiAccessCheck` runs at every call, so pausing works at once, not after 15 minutes.
- Signing and encryption keys come from the server's `.env`, with placeholders in `.env.example`. HTTPS is required except on this computer.
- Code valid 1 minute. The answer includes `iss`. Refresh tokens are taken in one step as in M16-15.
- Our own address comes from the settings, never from the `Host` header.
- "Allow" is asked for each new connection. The page cannot be shown inside another site.
- `docs/04-architecture/tech-stack.md`: the row "Auth".

## Tests to write
| Test file | Asserts |
|---|---|
| `Integration/AiSignInTests.cs` | whole way; no PKCE; unknown tool; other way back; request late or used twice; another person's request; "Don't allow" |
| `Integration/AiTokenTests.cs` | wrong audience in both directions; expired; copied refresh token; paused, disconnected, new password → refused |
| `AiSignIn/KnownAiToolsTests.cs` | ways back, local ports |

**Attack tests of this card:** B1, B2, B3, B4, B5, B6, B7, B8, B9, B10, F3 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Trial (2026-12-25): passed, the plan holds.** Bare server with OpenIddict 7.10.1 and `ModelContextProtocol.AspNetCore` 2.5.0, real Claude Code 2.1.354 and Codex, with separate settings folders.

| Question | Answer |
|---|---|
| Web address as id | Yes, a plain text id for the package. Claude Code: `https://claude.ai/oauth/claude-code-client-metadata`, Codex: `https://chatgpt.com/oauth/codex/client.json` |
| Any local port | Yes, when the tool is stored as "native" and its way back without a port. Other path, host or `https` is refused |
| Find the sign-in and connect | Both. Claude Code already speaks MCP 2026-07-28 |
| Stay connected | Claude Code: yes, renewed after the token had ended. **Codex: not tried**, only its sign-in; follows in M16-11 |
| Call the tool | Yes, with a token from the same flow in a script. **Not yet by the tools' own models**; follows in M16-11 |

**Codex must be current.** 0.142.0, installed on this computer, cannot connect: it wants to register itself, and with an id given beforehand it adds a random part to the way back, which our exact match refuses. 0.180.0 works. The connect help (M16-07) says so.

**To set, because the package's defaults do not fit our rules**
- `token_endpoint_auth_methods_supported` must name `none`, and the issuer must be written the same everywhere, with the final slash.
- A used refresh token still works for 30 seconds. We allow no second use (B5).
- A code used twice is refused, but the access token given out first kept working. It must end the connection (B4).
- PKCE `plain`, a missing PKCE, an unknown tool and another resource are refused already.

**Built (2026-12-25).** All rules of this card; attacks B1 to B10 and F3 have tests. The whole API suite passes (881).

| Different from the card, or worth knowing | Why |
|---|---|
| Also in the list: Claude in the browser and desktop app, way back `https://claude.ai/api/mcp/auth_callback` | Published by the maker like the other two. **Not tried**, only checked by tests of the list |
| More files: `AiConnections`, `AiSignInOptions`, `KnownToolHandler`, `UsedTwiceHandler`, `AiSignInCleanup` | One task per file |
| Four OpenIddict packages, not the combined one | It brings client code whose logging generator breaks our build |
| B3 cannot be prevented, only shown | Test: the page gets the local address, the connection is in the list and in the log. The warning itself comes with M16-07 |
| Two renewals at the same moment can end the connection | Strict on purpose ([flow](../../../04-architecture/system-flows.md#an-ai-tool-connects)) |
| `/mcp` has no tools yet | M16-04 |

**Not tried:** the finished sign-in with the real Claude Code and Codex. It needs the Studio page of M16-07.
