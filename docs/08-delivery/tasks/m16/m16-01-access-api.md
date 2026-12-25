---
category: delivery
title: "M16-01 API: accounts, requests and guests"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-01
milestone: M16
feature: M16-FA
type: build
wave: 3
depends_on: [M16-00, M16-15]
model: main
owns: [api/, packages/api-client/, docs/04-architecture/data-model.md]
---

# M16-01 API: accounts, requests and guests

## Goal
People can ask for access by making an account, you decide, and you can let in guests without one.

## Files
`Features/AiAccess/`: `AccessRequestEndpoints.cs`, `PeopleEndpoints.cs`, `GuestEndpoints.cs`, `GuestKeyRules.cs`, `GuestKeyAuthentication.cs`, `PasswordResetEndpoints.cs`, `AiAreas.cs`, `AiAccessCheck.cs`; `Features/StaffAuth/StaffPolicies.cs`; entities, migration `AddAiAccess`.

## Endpoints
| Method and address | Who | Does |
|---|---|---|
| `POST /ai-access/requests` | anyone | makes a waiting contributor account |
| `POST /staff/login`, `/refresh`, `GET /staff/me` | as today | `me` also gives access state, areas and your note |
| `GET /staff/ai-access/people`, `POST …/{id}/approve`, `…/decline`, `PATCH …/{id}` | admin | decide; areas, pause, resume |
| `POST /staff/ai-access/people/{id}/password-link` | admin | one-time link, contributors only |
| `POST /staff/password-reset` | anyone with the link | new password; ends all sessions and connections |
| `GET`, `POST /staff/ai-access/guests`, `DELETE …/{id}` | admin | the key is in the answer to `POST` only |
| `GET`, `PUT /staff/ai-access/settings` | admin | all access on or off; requests on or off |

## Rules
- **Existing rights must not widen.** `StaffOnly` today lets every staff role in. It becomes admin, author and reviewer; approved contributors get their own policy `Contributor`; waiting, declined and paused ones only `me` and sign-out. A guest cannot sign in at all.
- **Check word:** two words from a list without similar ones, made by the server, shown to the person after sign-in while waiting. `approve` needs it; 5 wrong tries decline the request. It is never shown to the admin.
- Every step writes a `security_event`.
- `AiAccessCheck` is the one place that answers "may this person use AI access now, and for which areas?": switch on, approved, not paused. Both ways of signing in use it at every call.
- Requests: off until the admin turns them on; password rules and hashing as today; 3 per hour per address; at most 100 waiting. **The same answer for a known and an unknown email**, taking the same time; an existing account is never changed.
- `staff_user.email` may now be empty, for guests only, enforced by a database rule.
- Guest key: `dlk_` + 32 random bytes in base64url, stored as SHA-256. Its own scheme, valid only at `/mcp/guest`. `last_used_at` is written at most once a minute.
- Password link: 32 random bytes, stored as a hash, 24 hours, one use; the code sits after `#`, so it reaches no log.
- Old requests are deleted as in the [spec](../../../01-product/ai-access-spec.md#with-an-account). Never log keys, links, passwords or emails.

## Tests to write
| Test file | Asserts |
|---|---|
| `AiAccess/GuestKeyRulesTests.cs`, `AiAccessCheckTests.cs` | form, hash, end date; every state |
| `Integration/AccessRequestTests.cs` | whole way; known email; requests off; limits; deleted in time |
| `Integration/GuestTests.cs` | shown once; ended, expired, switched off → 401; cannot sign in |
| `Integration/PasswordResetTests.cs` | used, late, for an admin → refused; old sessions end |
| `Integration/AuthorizationTests.cs` | contributor in each state and guest refused at every existing staff, parent and device address |

**Attack tests of this card:** A1, A2, A4, A5, A6, A7, C1 ([list](../../../05-policies/ai-access-security.md#attack-list)). The card is done only when they pass.

## Static checks
`dotnet build` without warnings, `dotnet format --verify-no-changes` → exit 0. Then `pnpm api:generate` and commit the client.

## Report
**Done (2026-12-25).** All endpoints of the table, the policies `StudioAccount` (sees only its own state) and `Contributor`, `GuestKeyAuthentication`, the security log and the clean-up. 776 API tests pass. Attack tests A1, A2, A4 to A7 and C1 pass; C1 checks every address for contributors in all four states and for guests.

**More than planned**
- Table `ai_settings` for the two switches; without its row everything is off.
- `GET /ai-access/requests` (public): are requests open, and which version of the terms. The sign-in page of M16-07 needs it.
- `GET /staff/ai-access/log`: the newest 200 entries of the security log, for M16-07.
- `staff_user.session_round`: a new password also ends access tokens that are already out.
- `create-staff` accepts only admin, author and reviewer; it would have taken the new roles by name.
- A request that cannot be read is answered with 400 in development too, as in production.

**To know**
- Authors and reviewers have only the areas they are given; the admin has all. Pausing them stops AI tools, not their work in the Studio.
- The terms have the version `2026-12-25-draft` until the lawyer has seen them. Requests stay off until then.
- The guest key is tested directly at the sign-in, because `/mcp/guest` comes with M16-04.
- A new password must also end connections: M16-14 adds that to `StaffSessions.EndAllAsync`.
