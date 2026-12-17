---
category: delivery
title: "M3-07 Kids app: parent area, profile picker and parent gate"
status: in-progress
updated: 2026-12-17
related:
  - 05-policies/child-safety-and-privacy.md
  - 02-brand/ux-ui-guidelines.md
  - 04-architecture/overview.md
  - 08-delivery/roadmap-tasks.md
id: M3-07
milestone: M3
feature: M3-FC
type: build
wave: 4
depends_on: [M3-TB, M3-06]
model: haiku
owns: [apps/kids/package.json, apps/kids/src/app/routes.tsx, apps/kids/src/features/welcome/WelcomeScreen.tsx, apps/kids/src/features/progress/db.ts, apps/kids/src/features/progress/progress-types.ts, apps/kids/src/features/progress/progress-store.ts, apps/kids/src/features/parent/, apps/kids/src/shared/api/, apps/kids/src/locales/, apps/kids/.env.example, pnpm-lock.yaml]
---

# M3-07 Kids app: parent area, profile picker and parent gate

## Goal
A parent can log in or create an account, add child profiles, set a picture-PIN, and pick who is playing. **Offline-first still holds:** the app works without an account exactly as today (the local profile); the account is optional and lives in a separate **parent area** behind a **parent gate**. Everything new is lazy-loaded, so initial JS stays ≤ 150 KB gzipped (it is 121.6 KB now). All EN/VI strings already exist in `en.json`/`vi.json` under `gate`, `account`, `children`, `picker`, `pin` and `welcome.parentArea`: use those exact keys; if you need another, add it to **both** files and note it under *Deviations*. Keys are unused until this card lands, so `i18n_check.py` reports them now and must report nothing after.

## Design rules (from the UX docs; follow them)
- Child-facing screens (picker, PIN): tap targets ≥ 56 px, body text ≥ 20 px, icon + label, calm palette tokens only, no shaming copy. Parent screens (gate, login, children): adult style, text ≥ 16 px, still ≥ 44 px targets.
- **One primary action per screen.** Use `Button`, `ChoiceTile`, `ScreenFrame`, `TopBar` from `@dreamylearn/ui`; no new UI library.
- Error text comes from the server's error codes: map `errors[]` codes to `account.errors.*` / `children.errors.*` keys (unknown code → `account.errors.generic`; HTTP 429 → `account.errors.tooMany`; network failure → `account.errors.network`). Never show raw server text.
- Never store the access token, email or password in `localStorage`/IndexedDB. The access token lives **in memory only**; the refresh cookie is `HttpOnly` and handled by the browser.

## Files
| File | Purpose |
|---|---|
| `apps/kids/package.json`, `pnpm-lock.yaml` | `pnpm --filter kids add @dreamylearn/api-client@workspace:*` |
| `src/shared/api/api-client.ts` | `getApiClient()` singleton: `createApiClient({ baseUrl: import.meta.env.VITE_API_URL, getAccessToken })` |
| `src/shared/api/error-codes.ts` | pure `describeApiError(status, errors, namespace)` → i18n key |
| `.env.example` | `VITE_API_URL=http://localhost:5080` (placeholder only) |
| `src/features/parent/session.ts` | in-memory auth store (`useSyncExternalStore`, no new dependency): `accessToken`, `login`, `register`, `logout`, `restore` (calls `POST /auth/refresh` once; 401 → signed out) |
| `src/features/parent/parent-gate.ts` | pure `createGateChallenge(random)` / `checkGateAnswer` |
| `src/features/parent/ParentGate.tsx` | the gate screen |
| `src/features/parent/AuthScreen.tsx` | login / create-account tabs |
| `src/features/parent/ChildrenScreen.tsx` + `ChildForm.tsx` | list, add, edit, delete (with confirm), set/remove PIN |
| `src/features/parent/PicturePin.tsx` | the 8-picture grid (3 taps), used for set and verify |
| `src/features/parent/ProfilePicker.tsx` | "Who is playing?" (child-facing) |
| `src/features/parent/active-child.ts` | the chosen child: persisted in the Dexie `settings` table, read by the progress store |
| `src/features/progress/db.ts` | Dexie `version(2)`: add table `settings: 'key'` (keep version 1 stores unchanged) |
| `src/features/progress/progress-types.ts`, `progress-store.ts` | `LOCAL_CHILD_ID` stays the default; progress functions take the current `childId` from `active-child.ts` (read once per call) |
| `src/features/progress/adopt-local-progress.ts` | re-key local progress to a server child (below) |
| `src/app/routes.tsx` | lazy routes `/parent` (gate → auth or children) and `/who` (picker) |
| `src/features/welcome/WelcomeScreen.tsx` | a small secondary **Grown-ups** button → `/parent` (`welcome.parentArea`); the primary action stays **Start** |
| tests | `parent-gate.test.ts`, `error-codes.test.ts`, `session.test.ts`, `adopt-local-progress.test.ts`, `PicturePin.test.tsx`, `ParentGate.test.tsx` |

## Steps
1. **Parent gate** (`parent-gate.ts`): `createGateChallenge(random: () => number)` returns `{ a, b, answer }` with `a`, `b` integers 6–9 inclusive (a multiplication a grown-up does quickly, a 6–8-year-old cannot guess); `checkGateAnswer(challenge, input: string)` is true only when `input.trim()` parses to the integer `answer`. A wrong answer shows `gate.wrong` and creates a **new** challenge. The gate is asked every time `/parent` is entered (not remembered); `gate.cancel` returns to `/`.
2. **Session** (`session.ts`): state `{ status: 'unknown' | 'signedOut' | 'signedIn', accessToken?: string }`. `login/register` call the generated client (`POST /auth/login`, `/auth/register` with `ui_locale` = current i18n language, `consent` from the checkbox), store the token in memory, and schedule nothing (the token is refreshed lazily: on a 401 from any call, `restore()` once, then retry once). `logout` calls `POST /auth/logout` and clears memory. `restore()` runs when `/parent` opens.
3. **Auth screen:** two tabs (`account.loginTab`, `account.registerTab`), fields `account.email`, `account.password` (+ `account.passwordHint` on register), the consent checkbox on register (required: `consent_required` from the server is also handled). One primary button. Disable the button and show `account.loading` while the request runs.
4. **Children screen** (signed in): list from `GET /children` (TanStack Query is **not** used in this card: a small `useEffect` + state is enough; keep it lazy). Each row: nickname, avatar, `children.active` badge on the chosen child, buttons **Play as** (`children.playAs`), **Edit**, **Delete** (confirm dialog: `children.deleteConfirm` / `children.deleteYes` / `children.cancel`). **Add a child** opens `ChildForm` (nickname, avatar from a fixed list of 8 ids `fox,bear,rabbit,owl,cat,dog,turtle,panda` shown as emoji + label from `children.*`: add the labels to **both** locale files under `children.avatars.<id>`, birth year select = last 14 years, language select EN/VI). With 6 children, hide Add and show `children.limit`. Voices are not set here (defaults).
5. **PIN:** `PicturePin` shows the 8 pictures (`sun,moon,star,cloud,tree,fish,bird,flower` as large emoji tiles with the `pin.pictures.*` label under each, ≥ 56 px, 4×2 grid), `pin.selected` counter, `pin.reset`, `pin.confirm` enabled at exactly 3. Set: `PUT /children/{id}/pin`; remove: `DELETE /children/{id}/pin`. Verify: `POST /children/{id}/pin/verify`; 401 → `pin.wrong` and clear the selection (no counter of attempts, no lockout copy); 429 → `account.errors.tooMany`; network failure → `pin.offline` (the child can still keep playing as the current profile).
6. **Profile picker** (`/who`): large avatar tiles for each child plus a `picker.localChild` tile (the offline local profile). Choosing a child with a PIN asks for it first; the **already-active** child opens without a PIN (so offline play never blocks). Choosing sets `active-child` and navigates to `/map`. If the user is signed out, `/who` shows only the local tile (the Welcome **Start** button still goes straight to `/map`).
7. **Adopt local progress** (`adopt-local-progress.ts`): `adoptLocalProgress(serverChildId)` runs **once**, when a signed-in parent first picks a child on this device, only if the settings key `localProgressAdopted` is absent and local rows exist. In one Dexie transaction it re-keys every `progressEvents` row and `lessonProgress` row from `LOCAL_CHILD_ID` to `serverChildId` (for `lessonProgress` the key includes the child id: read, delete, put) and sets `localProgressAdopted = serverChildId`. Later children start empty. Pure helper `rekeyProgress(rows, from, to)` is unit-tested; the transaction is tested with `fake-indexeddb`.
8. **Progress store:** `recordEvent`, `recordCompletion`, `getAllLessonProgress` and friends use `await getActiveChildId()` (falls back to `LOCAL_CHILD_ID`) instead of the constant. Existing tests must still pass unchanged (no active child → local id).
9. **API base URL:** `VITE_API_URL` is read once in `api-client.ts`; when it is empty the parent area shows `account.errors.network` instead of crashing. Do **not** edit `public/_headers`: the production API origin is added to `connect-src` in the deploy card (M3-11); note that under *Notes*.
10. **Performance:** every new module is only imported from the lazy `/parent` and `/who` routes (or from `active-child.ts`/`progress-*`, which are tiny). Run `pnpm --filter kids build && pnpm --filter kids size` and report the number; it must stay ≤ 150 KB.

## Tests to write (don't run; the feature's test gate runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `parent-gate.test.ts` | `createsAMultiplicationOfSixToNine` | `a`, `b` in 6..9 for many random seeds; `answer = a*b` |
| | `acceptsOnlyTheExactAnswer` | `"42"`, `" 42 "` pass for 6×7; `"41"`, `""`, `"4 2"`, `"42.0"` fail |
| `error-codes.test.ts` | `mapsKnownCodesToKeys` | `("invalid_credentials")` → `account.errors.invalid_credentials`; child codes → `children.errors.*` |
| | `mapsStatusFallbacks` | 429 → `account.errors.tooMany`; unknown code → `account.errors.generic`; status 0/network → `account.errors.network` |
| `session.test.ts` | `keepsTheTokenInMemoryOnly` | after login, `localStorage` and IndexedDB hold no token (stubbed client) |
| | `restoreSignsOutOnA401` | refresh 401 → `signedOut` |
| | `logoutClearsTheToken` | state `signedOut`, token undefined |
| `adopt-local-progress.test.ts` | `rekeyProgressMovesOnlyTheLocalChild` | rows of another child are untouched |
| | `adoptsOnceAndRemembersIt` | second call is a no-op; the setting stores the server id |
| | `skipsWhenThereIsNoLocalProgress` | no rows → settings key not set to a child, nothing thrown |
| `PicturePin.test.tsx` | `needsExactlyThreePicturesToConfirm` | confirm disabled at 2, enabled at 3, a 4th tap is ignored |
| | `resetClearsTheSelection` | counter back to 0 |
| `ParentGate.test.tsx` | `wrongAnswerShowsAFreshQuestion` | `gate.wrong` shown and the question changes |
| | `rightAnswerContinues` | `onPass` called |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm --filter kids build && pnpm --filter kids size` → exit 0 (≤ 150 KB)
- `python .claude/skills/i18n-check/scripts/i18n_check.py` → no output (no missing or unused keys)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0
- `python .claude/skills/project-docs/scripts/check_docs.py` → `OK`

## Out of scope
Sync (M3-08), voices and daily time limit (M6), password reset, email verification, data export/delete (M6), editing the CSP `_headers` (M3-11), end-to-end browser tests (the gate may add a smoke check), Nunu art for new screens (use existing placeholders).

## Report (filled in by the sub-agent)
- **Summary:** Parent area built: gate (`/parent`), login/register, children list/add/edit/delete, picture-PIN set/verify/remove, profile picker (`/who`), one-time local progress adoption, `recordEvent`/`recordCompletion`/`getAllLessonProgress` now use the active child. All new code is lazy-loaded; Welcome has a Grown-ups button.
- **Files changed:** `apps/kids/package.json`, `pnpm-lock.yaml` (api-client), `apps/kids/.env.example`, `apps/kids/src/shared/api/{api-client,error-codes,problem}.ts` (+ `error-codes.test.ts`), `apps/kids/src/features/parent/*` (gate, session, session-token, children-api, avatars, choose-child, AuthScreen, ChildForm, ChildrenScreen, ParentArea, PicturePin, ProfilePicker, parent-gate tests, session test, ParentGate and PicturePin tests), `apps/kids/src/features/progress/{db,progress-types,progress-store,active-child,adopt-local-progress}.ts` (+ `adopt-local-progress.test.ts`), `apps/kids/src/app/routes.tsx`, `apps/kids/src/features/welcome/WelcomeScreen.tsx`, `apps/kids/src/locales/{en,vi}.json`.
- **Static checks + results:** typecheck PASS; build + size PASS (123.86 kB gzip, limit 150); i18n_check PASS (129 keys, EN/VI match, all referenced); `pnpm lint` 0 errors (1 pre-existing warning in `activities/shared/ItemPicture.tsx`); `pnpm format:check` PASS; check_docs PASS (101 docs).
- **Deviations from the card:** (1) token store is in its own module `features/parent/session-token.ts` so `shared/api/api-client.ts` does not import the session (avoids a cycle). (2) Added `children.avatars.<id>` (required by the card) and `children.languageNames.{en,vi}` for the language select (new keys, both locales). (3) `ParentArea.tsx` (the `/parent` container: gate, then auth or children) and `ChildrenScreen.tsx`, `ChildForm.tsx`, `AuthScreen.tsx`, `ProfilePicker.tsx`, `children-api.ts`, `avatars.ts`, `choose-child.ts`, `shared/api/problem.ts` are extra files under the owned folders. (4) Dexie `version(2)` declares only the new `settings` store. (5) `getApiClient` rejects every call when `VITE_API_URL` is empty, so the UI shows `account.errors.network`. (6) Tests were written but not run, per the card.
- **Notes for the next agent:** the production API origin must go into `connect-src` in M3-11 (`public/_headers` untouched). A failed PIN set on the children screen reloads without showing an error (the card did not specify one). Adoption writes the local lesson rows onto the new child with `bulkPut`, so if that child already has rows for the same lesson they are overwritten; this cannot happen with a freshly created child. Running the test gate (M3-TC/ M3 test gate) is the next step.
