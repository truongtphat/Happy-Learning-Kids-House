---
category: delivery
title: "M16-03 API: proposals"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-03
milestone: M16
feature: M16-FA
type: build
wave: 7
depends_on: [M16-02]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md]
---

# M16-03 API: proposals

## Goal
One inbox for everything that is not a lesson.

## Files
`Features/Proposals/`: `ProposalEndpoints.cs`, `ProposalService.cs`, `ProposalRules.cs`, one `IProposalKind` per kind; migration `AddProposals`.

```csharp
public interface IProposalKind
{
    string Name { get; }                                   // scene, coloring-picture, crayons, level, idea
    string Area { get; }
    IReadOnlyList<ContentProblem> Check(JsonElement content);
    Task<AcceptedAs> AcceptAsync(ContentProposal proposal, CancellationToken cancellationToken);
}
```

| Kind | Accepting makes |
|---|---|
| `scene` | a new scene draft; for a changed copy also a new one, named "… (proposal)" |
| `coloring-picture` | a hidden picture |
| `crayons` | the kit draft; asks first when the kit changed since the proposal was made |
| `level` | the level or the order. Children notice neither: a level shows only with published lessons, and only levels without lessons can move |
| `idea` | nothing; marks it as wanted |

| Method and address | Who | Does |
|---|---|---|
| `GET /staff/proposals`, `/{id}` | admin all, contributor own | list by state and kind |
| `POST /staff/proposals/{id}/accept`, `/decline` | admin | decide, with a note |

## Rules
- Checks are those of M14-05 and M15-02, reused, not copied.
- `based_on` holds the version or time the AI saw. A newer one → 409 `changed_since`, and accepting again confirms.
- Accepting sends the hash of what was shown; a proposal changed meanwhile → `changed_since`.
- Accepting twice makes one thing. Accepting never publishes.
- Ideas: title ≤ 120, text ≤ 10,000 characters, shown as plain text.
- An upload belongs to its maker until something with it is accepted; then it is in the library. Unused uploads are deleted after 30 days.

## Tests to write
| Test file | Asserts |
|---|---|
| `Proposals/ProposalRulesTests.cs` | each kind, limits |
| `Integration/ProposalTests.cs` | accept each kind, twice, changed since; decline with note; nothing reaches the published files; other contributor → 404 |

**Attack tests of this card:** C2 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Built (2026-12-25).** All five kinds are accepted into drafts or hidden things; nothing reaches the published files.

| Different from the card, or worth knowing | Why |
|---|---|
| Two codes: `changed_since` (the proposal changed after you looked) and `newer_state` (the scene, crayons or order changed) | The first means "look again", the second can be confirmed with `evenIfNewer` |
| `ProposalService` also makes, changes and withdraws proposals, without an address in the API | Only the tools of M16-06 need it. The limit of 30 open ones is counted here (admin 300) |
| Authors and reviewers see their own proposals too | They may use AI tools with their account |
| Someone else's waiting upload counts as missing, also in lessons | Attack C2 would have worked through a lesson |
| Creating a scene or picture and a level inside another step moved to shared code | The Studio and the inbox use the same |
| `media_asset` has `owner_id`, `uploaded_at`, `made_with` | Owner and the 30 days |

**For M16-06:** set these three fields when a picture is uploaded; source and tool still need their fields. **For M16-08:** the library does not list waiting uploads; a proposal names its pictures with their ids, and lessons need the same for the preview.
