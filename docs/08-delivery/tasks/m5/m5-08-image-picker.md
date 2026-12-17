---
category: delivery
title: "M5-08 Admin image picker for activity forms"
status: in-progress
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-08
milestone: M5
feature: M5-FB
type: build
wave: 2
depends_on: []
model: haiku
owns: [apps/admin/src/features/editor/forms/ImagePathField.tsx, apps/admin/src/features/editor/forms/ImagePathField.test.tsx, apps/admin/src/features/editor/forms/choice/ChoiceListEditor.tsx, apps/admin/src/features/editor/forms/pairs/ItemFields.tsx, apps/admin/src/locales/]
---

# M5-08 Admin image picker for activity forms

## Goal
Authors pick an uploaded image from the media library instead of typing a file name into the activity forms. The typed field stays as a fallback so a name from a seed pack still works.

## Context
- `listMedia({ kind: 'image' })` in `apps/admin/src/features/media/media-api.ts` returns `{ ok: true, data: MediaAsset[] }` or `{ ok: false, errorKey }`. A stored image's file name is `asset.r2Key` (`{guid}.{ext}`); that is the string a lesson item keeps in `image`.
- Image inputs exist in `forms/choice/ChoiceListEditor.tsx` (around the `editor.choice.image` label) and in `forms/pairs/ItemFields.tsx`.
- Admin text uses i18next; add every string to `apps/admin/src/locales/en.json` and `vi.json`.

## Files
| File | Purpose |
|---|---|
| `forms/ImagePathField.tsx` | Props `{ label: string; value: string \| undefined; readOnly: boolean; onChange(value: string \| undefined): void }`. Renders the existing text input (typed fallback) and, under it, a `<select>` filled once on mount from `listMedia({ kind: 'image' })`. Option value and text are `asset.r2Key`, first option is an empty "none" option. Choosing an option calls `onChange(key)`; choosing none calls `onChange(undefined)`. If the list fails or is empty, render only the text input. Disabled when `readOnly`. |
| `forms/ImagePathField.test.tsx` | Tests below |
| `forms/choice/ChoiceListEditor.tsx`, `forms/pairs/ItemFields.tsx` | Replace the hand-written image `<label><input>` with `<ImagePathField>` (same `onChange` behaviour: empty becomes `undefined`) |
| `locales/en.json`, `locales/vi.json` | `editor.image.pick` ("Pick an uploaded image" / "Chọn ảnh đã tải lên"), `editor.image.none` ("No image" / "Không có ảnh"); keep the existing `editor.choice.image*` keys |

## Steps
1. Create `ImagePathField.tsx` (feature-local; no new dependencies; load the list in a `useEffect` with a cancelled flag).
2. Swap it into the two forms; delete the old inline image inputs.
3. Add the locale keys in both files (VI marked as machine text in the report).
4. Write the tests.

## Tests to write (don't run; gate M5-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `ImagePathField.test.tsx` | shows uploaded images as options | mock `listMedia` ok with two assets → both `r2Key`s are options |
| same | picking an option reports the key | `onChange` called with the key |
| same | choosing none clears the value | `onChange(undefined)` |
| same | typed value still works | typing a name calls `onChange(name)`; empty text → `undefined` |
| same | falls back to the text input when the list fails | `listMedia` returns `{ ok: false }` → no `<select>`, input present |
| same | read only disables both | `readOnly` → input and select disabled |

## Static checks (run these, all must pass)
- `pnpm --filter admin typecheck` → exit 0
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
- Uploading from the form, image thumbnails, the media list `locale` field.

## Report (filled in by the sub-agent)
- **Summary:**
- **Files changed:**
- **Static checks + results:**
- **Deviations from the card:**
- **Notes for the next agent:**
