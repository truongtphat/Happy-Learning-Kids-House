---
category: delivery
title: "M6-17 Parent area tabs (children, progress, settings)"
status: in-progress
updated: 2026-12-20
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-17
milestone: M6
feature: M6-FB
type: build
wave: 7
depends_on: [M6-01, M6-03]
model: haiku
owns: [apps/kids/src/features/parent/ParentArea.tsx, apps/kids/src/features/parent/ParentTabs.tsx, apps/kids/src/features/parent/ParentTabs.test.tsx, apps/kids/src/features/parent/ChildSelect.tsx]
---

# M6-17 Parent area tabs (children, progress, settings)

## Goal
After the parent gate and sign-in, the parent area has three tabs: **Children** (the existing `ChildrenScreen`), **Progress** (`DashboardScreen`) and **Settings** (`SettingsScreen`). Progress and Settings act on one chosen child.

## Files
| File | Purpose |
|---|---|
| `parent/ChildSelect.tsx` | a labelled `<select>` of children; props `{ children: ChildProfile[]; value?: string; onChange: (id: string) => void }` |
| `parent/ParentTabs.tsx` | tab bar and panels; props `{ onPlay: (childId: string) => void; onAccountDeleted: () => void }` |
| `parent/ParentArea.tsx` | renders `ParentTabs` where it rendered `ChildrenScreen` |

## Steps
1. `ParentTabs.tsx`: state `tab: 'children' | 'progress' | 'settings'` (default `'children'`), `children` (from `listChildren()` in `./children-api`, loaded on mount and again whenever the tab changes) and `selectedId` (default: the first child's id, kept if still in the list). The tab bar is a `role="tablist"` with three `role="tab"` buttons (`aria-selected`, labels `t('parentTabs.children')`, `t('parentTabs.progress')`, `t('parentTabs.settings')`), each at least 56 px tall; the panel has `role="tabpanel"`.
   - `children` panel: `<ChildrenScreen onPlay={onPlay} />`.
   - `progress` panel: with no children show `t('parentTabs.noChildren')`; else `ChildSelect` (label `t('parentTabs.pickChild')`) and `<DashboardScreen child={selected} />` (from `./dashboard/DashboardScreen`).
   - `settings` panel: `ChildSelect` only when there is at least one child, and `<SettingsScreen child={selected} onAccountDeleted={onAccountDeleted} />` (from `./settings/SettingsScreen`).
   Load `DashboardScreen` and `SettingsScreen` with `React.lazy` inside a `Suspense` whose fallback is `<p className="text-lg">{t('account.loading')}</p>`.
2. `ChildSelect.tsx`: `<label>` + `<select>`; option text is the child's nickname.
3. `ParentArea.tsx`: replace the `<ChildrenScreen … />` element with `<ParentTabs onPlay={(childId) => void chooseChild(childId).then(() => navigate('/map'))} onAccountDeleted={() => navigate('/')} />`. Remove the now-unused `ChildrenScreen` import. Nothing else changes.

## Tests to write (don't run; gate M6-TB runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `ParentTabs.test.tsx` | `startsOnChildren` | mock `./children-api` (`listChildren`) and the two lazy screens with simple stubs; the Children tab is selected |
| | `switchesToProgressAndShowsTheFirstChild` | click Progress; the dashboard stub receives the first child |
| | `changingTheChildUpdatesTheDashboard` | choose the second child in the select; the stub receives it |
| | `progressWithoutChildrenShowsAHint` | empty list shows the no-children text |
| | `settingsPassesTheAccountDeletedCallback` | the settings stub can call `onAccountDeleted` and the prop is called |
| `ParentGate.test.tsx` and other existing parent tests | still pass | unchanged |

## Static checks (run these, all must pass)
- `pnpm --filter kids typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Routes per tab, new strings, the rewards page (it is a child route, `/rewards`).

## Report (filled in by the sub-agent)
- **Summary:** Added `ParentTabs` (Children / Progress / Settings tabs with a shared child picker) and `ChildSelect`; `ParentArea` now renders `ParentTabs` instead of `ChildrenScreen`. Dashboard and Settings are lazy-loaded behind `Suspense`. Tests written, not run.
- **Files changed:** `apps/kids/src/features/parent/ParentTabs.tsx` (new), `ChildSelect.tsx` (new), `ParentTabs.test.tsx` (new), `ParentArea.tsx` (edited), this card.
- **Static checks + results:** `pnpm --filter kids typecheck` exit 0; `pnpm lint` exit 0 (one pre-existing warning in `features/activities/shared/ItemPicture.tsx`, not touched); `pnpm format:check` exit 0.
- **Deviations from the card:** `DashboardScreen` and `SettingsScreen` export named components, so `React.lazy` wraps them with `.then((module) => ({ default: module.X }))`. `pnpm install --frozen-lockfile` was needed in the fresh worktree before the checks could run (no lockfile change).
- **Notes for the next agent:** `ParentTabs` derives the selected child from `selectedId` (falls back to the first child). Its `listChildren()` reload on every tab change means the Progress and Settings child pickers reflect the latest list.
