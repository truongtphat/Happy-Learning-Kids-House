---
category: delivery
title: "M16-07 Studio: accounts, guests and connecting"
status: done
updated: 2026-12-25
related:
  - 08-delivery/m16-plan.md
  - 08-delivery/roadmap-tasks.md
id: M16-07
milestone: M16
feature: M16-FC
type: build
wave: 6
depends_on: [M16-14]
model: main
owns: [apps/admin/src/features/ai-access/access/, apps/admin/src/features/ai-access/ai-access-api.ts, apps/admin/src/features/session/, apps/admin/src/app/, apps/admin/src/locales/, apps/admin/src/shared/api/error-codes.ts, packages/ui/src/components/Icon/]
---

# M16-07 Studio: accounts, guests and connecting

## Goal
Asking, deciding and connecting take a few minutes and no manual.

## Files
| File | Purpose |
|---|---|
| `access/RequestAccessScreen.tsx` | public page `/request-access`, linked from sign-in when requests are on |
| `access/AccessStateScreen.tsx` | after sign-in: waiting, declined with the note, paused |
| `access/ConnectScreen.tsx` | `/connect`: which tool, what it may do, "Allow" |
| `access/NewPasswordScreen.tsx` | `/new-password` |
| `access/PeopleList.tsx`, `GuestList.tsx`, `NewGuestDialog.tsx` | admin |
| `access/ConnectionList.tsx`, `ConnectHelp.tsx` | connected tools; how to connect |
| `access/SecurityLog.tsx` | admin: security log |
| `app/AppLayout.tsx`, `RequireStaff.tsx`, `routes.tsx` | menu by role; contributors see only "AI access" and their own work |
| `locales/en.json`, `vi.json` | **all** [texts](../../m16-plan.md#texts) of M16 |

## Connect help
| Tool | With an account | Guest, with a key |
|---|---|---|
| Claude Code | `claude mcp add --transport http dreamylearn <address>/mcp`, then sign in | `.mcp.json` entry of type `http` for `<address>/mcp/guest` with the header `Authorization: Bearer ${DREAMYLEARN_KEY}` |
| Codex | `codex mcp add dreamylearn --url <address>/mcp`, then `codex mcp login dreamylearn` | the same with `/mcp/guest` and `--bearer-token-env-var DREAMYLEARN_KEY` |
| Claude's website and apps | add a connector with the address; needs the app online | – |

A key is never part of a command, because commands stay in the history of the terminal. The guest's steps can be copied as one message **without** the key. All are tried as written in M16-11.

## Rules
- `/connect` keeps its request while the person signs in, and shows the account it will use, with "Not you? Sign out".
- "Allow" and "Don't allow" have the same size; neither is pressed for the person.
- After "Allow", the browser goes only to the address the API returned.
- A guest key is shown once with "Copy"; it is never kept in the browser's storage or in an address.
- Approving needs the check word and shows the warning about unchecked emails; no area is chosen at the start.
- The switch for all AI access is at the top and asks once.

## Tests to write
| Test file | Asserts |
|---|---|
| `RequestAccessScreen.test.tsx`, `AccessStateScreen.test.tsx` | terms needed, same answer always, every state |
| `ConnectScreen.test.tsx` | sign-in in between, wrong account, late request, both answers |
| `PeopleList.test.tsx`, `GuestList.test.tsx` | areas needed, note, pause, password link; key once, end |
| `ConnectionList.test.tsx` | own, admin, disconnect |
| `AppLayout.test.tsx` | menu for each role and state |

## Static checks
`pnpm typecheck`, `pnpm lint`, `pnpm format:check` → exit 0. `i18n-check` skill.

## Report
**Built (2026-12-25).** All 462 Studio tests passed before three last small fixes; the tests of the changed parts passed again after them.

**Tried on a real server, in the browser:** ask on a phone-sized screen, tell the check word, approve, connect with the real Claude Code 2.1.354 and Codex 0.180.0 ("Don't allow" and "Allow"), guest key, log, Vietnamese. Claude Code then lists the server as connected.

| Different from the card, or worth knowing | Why |
|---|---|
| Contributor terms are a short list of four points, a draft | The exact text waits for the lawyer |
| Only the texts used here are in the language files | Texts of the inbox and usage come with M16-05 and M16-08; unused texts fail the check |
| `/staff/me` also returns name and email | The connect page must show the account |
| Sign-in is now `SignInSteps`, used by two pages | So the request stays in the address while the person signs in |
| Contributors are sent to "AI access" from every other page; their own work follows with M16-08 | The server refuses them there anyway |

**Not tried:** Claude's website and apps (needs the app online), and the guest's commands (M16-04 brings the address).
