---
category: delivery
title: "M6-03 Settings: language, daily time limit, export, delete account"
status: in-progress
updated: 2026-12-20
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-03
milestone: M6
feature: M6-FB
type: build
wave: 6
depends_on: [M6-16, M6-18]
model: haiku
owns: [apps/kids/src/features/parent/settings/]
---

# M6-03 Settings: language, daily time limit, export, delete account

## Goal
`SettingsScreen` (a component; M6-17 puts it in a tab) lets the signed-in parent change the app language, set one child's daily time limit, download all data, and delete the account ([spec](../../../01-product/m6-parent-area-spec.md#settings-parent-area-behind-the-parent-gate), [data export and delete](../../../01-product/m6-parent-area-spec.md#data-export-and-delete)). Voice and accent per child are **not** here: the kids app has no endpoint that lists voices (the child form sends no voice). Record this as a follow-up in the report.

## Files
| File | Purpose |
|---|---|
| `parent/settings/account-api.ts` | `exportAccount()`, `deleteAccount(password)` |
| `parent/settings/download-json.ts` | `downloadJson(filename, data)` |
| `parent/settings/SettingsScreen.tsx` | props `{ child?: ChildProfile; onAccountDeleted: () => void }` |

## Steps
1. `account-api.ts` (use `callApi` from `../call-api`, `withSession` from `../session`, `getApiClient`):
   - `exportAccount()` → `callApi(() => withSession(() => client.GET('/account/export')))`.
   - `deleteAccount(password: string)` → `callApi(() => client.DELETE('/account', { body: { password } }))` **without** `withSession`: a wrong password answers 401, and `withSession` would treat that as an expired session. Before calling, if `getAccessToken()` (from `../session-token`) is undefined, `await restore()` (from `../session`) once.
2. `download-json.ts`: creates `new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })`, an object URL, a temporary `<a download={filename}>`, clicks it, removes it and revokes the URL.
3. `SettingsScreen.tsx` sections, each a `<section>` with an `<h3>`:
   - **Language** (`t('settings.language')`): a `<select>` with English / Tiếng Việt (use `t('children.languageNames.en')` and `.vi`) whose value is `i18n.language`; on change call `changeLanguage` from `../../../shared/i18n/i18n` (the welcome screen does the same).
   - **Daily play time** (`t('settings.timeLimit')`, help text `t('settings.timeLimitHelp')`), shown only when `child` is set: a `<select>` over `TIME_LIMIT_OPTIONS` from `../../time-limit`; label `0` as `t('settings.timeLimitOff')` and others as `t('settings.timeLimitMinutes', { count })`; value from `getTimeLimitMinutes(child.id)`; on change `setTimeLimitMinutes(child.id, Number(value))` and show `t('settings.saved')` in a `role="status"` paragraph. When `child` changes, re-read the value.
   - **Your data** (`t('settings.dataTitle')`): `Button variant="secondary"` `t('settings.export')`. On click: `exportAccount()`; on success `downloadJson('dreamylearn-export.json', data)` and show `t('settings.exportDone')`; on failure show `t('settings.exportError')` (role="alert").
   - **Delete account** (`t('settings.deleteTitle')`): first only a `Button variant="ghost"` `t('settings.deleteStart')`. When pressed it shows `t('settings.deleteWarning')`, a password `<input type="password" autoComplete="current-password">` labelled `t('settings.deletePassword')`, a danger-free calm `Button` `t('settings.deleteConfirm')` (disabled while the password is empty or the call runs) and a `Button variant="secondary"` `t('settings.deleteCancel')`. On confirm: `deleteAccount(password)`. Success: `await setActiveChildId(LOCAL_CHILD_ID)` (from `../../progress/active-child` and `../../progress/progress-types`), `void logout()` (from `../session`), then `onAccountDeleted()`. Status 401 shows `t('settings.deleteWrongPassword')`; any other failure shows `t('settings.deleteError')` (both role="alert"). Never log or store the password; clear the field after the call.
   - Optional privacy link: if `import.meta.env.VITE_PRIVACY_URL` is a non-empty string, render `<a href=… target="_blank" rel="noopener noreferrer">` with `t('settings.privacy')`. This is the parent area, behind the gate. If `apps/kids/.env.example` exists, add the line `VITE_PRIVACY_URL=` (empty placeholder).
   All strings exist in both locale files; do not edit them.

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `download-json.test.ts` | `clicksADownloadLinkAndRevokes` | stub `URL.createObjectURL`/`revokeObjectURL`; an anchor with the filename is clicked; the URL is revoked |
| `SettingsScreen.test.tsx` | `changesTheLanguage` | selecting Tiếng Việt calls `changeLanguage('vi')` |
| | `savesTheTimeLimitPerChild` | choosing 30 stores 30 for `child.id` (`getTimeLimitMinutes`) |
| | `hidesTheTimeLimitWithoutAChild` | no `child` prop: the section is absent |
| | `exportsAndDownloads` | mock `./account-api` and `./download-json`; clicking Export downloads once and shows the done text |
| | `deleteNeedsAPasswordAndConfirm` | the confirm button is disabled until a password is typed; cancel hides the form |
| | `deleteSuccessSignsOut` | on `{ ok: true }` `onAccountDeleted` is called once |
| | `wrongPasswordShowsItsMessage` | `{ ok: false, status: 401 }` shows the wrong-password text and does not call `onAccountDeleted` |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Voice and accent pickers, clearing the device's local progress after deletion (follow-up for the security review), changing the password or email.

## Report (filled in by the sub-agent)
- **Summary:** Built `SettingsScreen` (language, per-child daily time limit, export, delete account) plus `account-api.ts` and `download-json.ts`, and wrote the card's 8 tests (not run).
- **Files changed:** `apps/kids/src/features/parent/settings/{account-api.ts,download-json.ts,SettingsScreen.tsx,download-json.test.ts,SettingsScreen.test.tsx}`, `apps/kids/.env.example` (`VITE_PRIVACY_URL=` placeholder).
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing react-refresh warning in `activities/shared/ItemPicture.tsx`, not touched); `pnpm format:check` exit 0.
- **Deviations from the card:** none in behavior. `SettingsScreen` reads the time limit from storage on render instead of copying it into state (no effect needed when `child` changes).
- **Notes for the next agent:** Voice and accent pickers are still out of scope (no voices endpoint). Follow-up for the security review: local IndexedDB progress stays on the device after account deletion (the card's out-of-scope item). The time-limit "saved" notice is not cleared when the selected child changes.
