---
category: delivery
title: "M4-12 Admin shell: staff sign-in, session and layout"
status: in-progress
updated: 2026-12-17
related:
  - 03-content/content-workflow.md
  - 08-delivery/tasks/m4/m4-01-staff-auth.md
  - 08-delivery/tasks/m3/m3-07-parent-area.md
id: M4-12
milestone: M4
feature: M4-FC
type: build
wave: 3
depends_on: [M4-01]
model: haiku
owns: [apps/admin/package.json, apps/admin/src/app/, apps/admin/src/shared/api/, apps/admin/src/features/session/, apps/admin/src/locales/, pnpm-lock.yaml]
---

# M4-12 Admin shell: staff sign-in, session and layout

## Goal
The admin app (`apps/admin`) gets staff sign-in, an in-memory session restored from the HttpOnly refresh cookie, a protected layout with navigation, and the API client. Later cards add screens as routes. Copy the pattern of `apps/kids/src/features/parent/session.ts` and `shared/api/*`; do not import from `apps/kids`.

## Design decisions (do not change)
- Access token lives in memory only (never localStorage). On app load call `POST /staff/refresh`; 401 → signed out.
- `withSession(call)`: runs a call, on 401 restores once and retries once (same as kids).
- Roles: decode nothing from the token; get the role from `GET /staff/me` (exists since M4-01) after sign-in and keep it in the session state `{ status: 'signedIn', role }`. Navigation hides links the role cannot use, but the server is the authority.
- Error codes map to i18n keys in `shared/api/error-codes.ts` (`describeApiError(status, codes)` → key; unknown → `errors.generic`; network failure (status 0) → `errors.offline`).
- UI follows the existing admin look (`@dreamylearn/ui` Button etc.), body text ≥ 16 px (staff tool, not the kids area), all strings in `en.json` + `vi.json` (mark machine VI with `// TODO(review-vi)` is not possible in JSON: list the keys in the card report instead).
- No kid-facing rules apply to tap size here, but keep one primary action per screen.

## Files
| File | Purpose |
|---|---|
| `package.json` | add dependency `@dreamylearn/api-client` via CLI |
| `src/shared/api/api-client.ts` | `getApiClient()` (base URL `import.meta.env.VITE_API_URL`) |
| `src/shared/api/problem.ts`, `error-codes.ts` (+ test) | problem codes → i18n keys |
| `src/features/session/session.ts` (+ test) | `useSession`, `login`, `logout`, `restore`, `withSession` |
| `src/features/session/session-token.ts` | in-memory token |
| `src/features/session/SignInScreen.tsx` (+ test) | email + password form |
| `src/app/AppLayout.tsx` | header (title, language switch, sign-out), nav, `<Outlet/>` |
| `src/app/RequireStaff.tsx` | redirects to `/sign-in` when signed out; waits while `unknown` |
| `src/app/routes.tsx`, `App.tsx` | routes: `/sign-in`, protected `/` (dashboard); later cards add routes here |
| `src/locales/en.json`, `vi.json` | keys: `nav.*`, `signIn.*`, `errors.*`, `roles.*` |

## Steps
1. `pnpm --filter admin add @dreamylearn/api-client@workspace:*` (CLI, not by hand).
2. Write the pure parts first (`error-codes.ts`, token holder), then session, then screens.
3. Error codes to cover: `invalid_credentials` (401 from `/staff/login`), `rate_limited` (429), `invalid_request`.
4. `VITE_API_URL` added to `apps/admin/.env.example` (placeholder only, `http://localhost:5080`); never commit a real `.env`.

## Tests to write (don't run; the gate runs them)
| Test | Asserts |
|---|---|
| `error-codes.test.ts` | each mapped code, unknown code, status 0 |
| `session.test.ts` | login stores token and loads role; failed login leaves signed out; `restore` 401 → signed out; `withSession` retries once on 401 (mock the client with a fake `fetch`) |
| `SignInScreen.test.tsx` | submits email+password, shows the mapped error, disables the button while sending |
| `RequireStaff.test.tsx` | redirects when signed out, renders children when signed in |
| `locales.test.ts` (exists) | EN and VI have identical keys |

## Static checks
- `pnpm --filter admin typecheck` → exit 0 · `pnpm lint` · `pnpm format:check` · `python .claude/skills/project-docs/scripts/check_docs.py` → OK

## Out of scope
Lesson, voice and media screens, token decoding, MFA, password reset, staff management UI.

## Report (filled in by the sub-agent)
- **Summary:** Admin shell built: staff sign-in (`/staff/login`), in-memory session restored from the refresh cookie (`/staff/refresh`), role read from `/staff/me`, protected layout with role-filtered nav, sign-out, error-code to i18n mapping. Tests written, not run.
- **Files changed:** `apps/admin/package.json` (+ `@dreamylearn/api-client@workspace:*`), `pnpm-lock.yaml`, `apps/admin/.env.example` (new), `src/shared/api/{api-client,problem,error-codes,error-codes.test}.ts`, `src/features/session/{session-token,session,session.test,SignInScreen,SignInScreen.test}.ts(x)`, `src/app/{AppLayout,RequireStaff,RequireStaff.test,routes}.tsx`, `src/app/App.tsx`, `src/locales/en.json`, `src/locales/vi.json`.
- **Static checks + results:** `pnpm --filter admin typecheck` exit 0 · `pnpm lint` exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched) · `pnpm format:check` pass · `check_docs.py` OK (111 docs).
- **Deviations from the card:**
  - `apps/admin/.env.example` is written although it is outside `owns` (card Step 4 asks for it).
  - `restore()` shares one in-flight refresh call, so StrictMode's double effect does not rotate the refresh token twice. Not in the card.
  - Error keys: `errors.invalid_credentials`, `errors.invalid_request` (for `invalid_email` / `missing_credentials`), `errors.rate_limited`, `errors.offline`, `errors.generic`. The card's list of codes was reworded to match the server's actual codes.
  - `DashboardScreen` is unchanged, so its own language switch now sits next to the header switch.
- **Notes for the next agent:**
  - VI strings that need review (`// TODO(review-vi)` cannot go in JSON): every `nav.*`, `signIn.*`, `errors.*`, `roles.*` value in `vi.json`.
  - Nav items are in `NAV_ITEMS` (`src/app/AppLayout.tsx`) with a `roles` list; later cards add screens as children in `src/app/routes.tsx`.
  - Role is typed as `string` from the generated client; no client-side authority.
  - `pnpm install` was needed in the worktree before typecheck would resolve `react` and `openapi-fetch`.
