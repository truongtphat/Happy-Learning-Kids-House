---
category: delivery
title: "M6-07 Static parent landing page"
status: in-progress
updated: 2026-12-18
related:
  - 01-product/m6-parent-area-spec.md
  - 08-delivery/roadmap-tasks.md
id: M6-07
milestone: M6
feature: M6-FB
type: build
wave: 1
depends_on: []
model: haiku
owns: [apps/landing/]
---

# M6-07 Static parent landing page

## Goal
A tiny static site for parents in EN and VI: no JavaScript, no tracking, no external requests ([spec](../../../01-product/m6-parent-area-spec.md#parent-landing-page)). Deployed later to its own Cloudflare Pages project (the deploy is M3-11 territory).

## Files
| File | Purpose |
|---|---|
| `apps/landing/package.json` | name `landing`, private, scripts `build` and `test`; devDependency `vitest` (same range as `apps/kids/package.json`, install with `pnpm --filter landing add -D vitest@^5.1.2`) |
| `apps/landing/src/index.html` | English page (`<html lang="en">`) |
| `apps/landing/src/vi/index.html` | Vietnamese page (`<html lang="vi">`) |
| `apps/landing/src/styles.css` | small stylesheet using the palette from `packages/ui/src/theme.css` (copy the custom properties it needs: `--color-paper`, `--color-card`, `--color-ink`, `--color-ink-soft`, `--color-primary`, `--color-border`; body text ≥ 20 px, calm, `prefers-reduced-motion` has nothing to honor because nothing moves) |
| `apps/landing/src/nunu.webp` | copy of `docs/readme-media/nunu.webp` (original art) |
| `apps/landing/scripts/build.mjs` | copies `src/` to `dist/`, writes `dist/_headers` (same security headers as `apps/kids/public/_headers` but `connect-src 'none'`, `script-src 'none'`) |
| `apps/landing/src/landing.test.ts` | tests below |

## Steps
1. Content of each page (same structure, both languages, no marketing exaggeration): heading with the product name; one paragraph "what it is" (an offline-first learning app for children aged 6–8, English and Vietnamese, Language and Math); three short points (calm and safe: no ads, no trackers, no external links for children; works offline; parents see progress and can export or delete the data); a link to the privacy notice (`/privacy/` placeholder href that M6-04's text will fill; use a relative link `privacy/`); a language link to the other page (`<a hreflang>`); footer "Not legal advice: see the privacy notice". No form, no email collection, no script, no iframe, no external URL.
2. Vietnamese text is machine-written: add an HTML comment `<!-- TODO(review-vi) -->` at the top of `vi/index.html`.
3. `build.mjs`: plain Node (`node:fs`), no dependencies. Tests run on `src/`.
4. Do not add the app to any deploy workflow.

## Tests to write (don't run; gate M6-TA runs them)
| Test file | Test name | Asserts |
|---|---|---|
| `landing.test.ts` | `pagesHaveNoScriptOrExternalUrl` | no `<script`, `<iframe`, `<form` and no `http://` or `https://` in either page or the stylesheet |
| | `pagesDeclareTheirLanguage` | `lang="en"` and `lang="vi"` |
| | `pagesLinkToEachOther` | each page contains an `hreflang` link to the other |
| | `pagesLinkToThePrivacyNotice` | both contain a `privacy/` link |
| | `imagesHaveAltText` | every `<img` has a non-empty `alt` |

## Static checks (run these, all must pass)
- `pnpm install` → exit 0 (lockfile updated by `pnpm add`)
- `pnpm --filter landing build` → exit 0 and `apps/landing/dist/index.html`, `dist/vi/index.html`, `dist/_headers` exist (`dist/` is git-ignored: check `.gitignore` already covers `dist`)
- `pnpm lint` → exit 0 · `pnpm format:check` → exit 0

## Out of scope
Deploy, custom domain, analytics, the privacy text itself (M6-04), a contact form.

## Report (filled in by the sub-agent)
- **Summary:** Built the static EN/VI parent landing page in `apps/landing` (no script, no form, no external URL, no tracking). `pnpm --filter landing build` writes `dist/` with `index.html`, `vi/index.html`, `styles.css`, `nunu.webp` and `_headers`. Tests written, not run (gate M6-TA).
- **Files changed:** `apps/landing/package.json`, `apps/landing/src/index.html`, `apps/landing/src/vi/index.html`, `apps/landing/src/styles.css`, `apps/landing/src/nunu.webp` (copy of `docs/readme-media/nunu.webp`), `apps/landing/scripts/build.mjs`, `apps/landing/src/landing.test.ts`, `pnpm-lock.yaml`.
- **Static checks + results:**
  - `pnpm install`: exit 0 (lockfile updated by `pnpm add -D vitest@^5.1.2`; existing peer warning in `packages/api-client` is unrelated).
  - `pnpm --filter landing build`: exit 0, outputs present.
  - `pnpm lint`: exit 0 (1 pre-existing warning in `apps/kids/src/features/activities/shared/ItemPicture.tsx`, not touched).
  - `pnpm format:check`: exit 0.
- **Deviations from the card:**
  - The Vietnamese page links back with `../` and to the privacy notice with `../privacy/` (relative to `vi/`), so the links resolve correctly from both pages. The English page uses `privacy/` as written.
  - The mascot image sits in the header of both pages (with alt text) so the `imagesHaveAltText` test has a subject.
- **Notes for the next agent:** `dist/` is git-ignored. Deploy to its own Cloudflare Pages project is out of scope here. The privacy page at `privacy/` must come from M6-04.
