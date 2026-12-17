---
category: delivery
title: "M4-11 Security review (M4: CMS)"
status: done
updated: 2026-12-17
related:
  - 05-policies/security.md
  - 08-delivery/tasks/m3/m3-13-security-review.md
id: M4-11
milestone: M4
feature: M4-FG
type: review
wave: 11
depends_on: [M4-TE]
model: main
owns: []
---

# M4-11 Security review (M4: CMS)

Scope: `git diff main...HEAD` (staff auth, lessons, media, voices, TTS, drafting, packs, admin app, kids preview). Method: [security-review skill](../../../../.claude/skills/security-review/SKILL.md).

## Result: pass, no critical or high findings
Scanners 4/4 clean (tracked secret files, gitleaks over history, `pnpm audit` high+, `dotnet` vulnerable packages).

## Checked and fine
- **Authorization:** every staff route sits behind `StaffOnly` or a stricter policy (`StaffAuthor`, `StaffReviewer`, `StaffAdmin`); the default and fallback policies stay parent-only, so staff tokens cannot reach parent routes and the reverse. Only login, refresh and logout are anonymous, and they are rate-limited.
- **Tokens:** the admin keeps the access token in memory (`session-token.ts`); `localStorage` holds only the UI language.
- **Uploads:** type decided from the bytes (PNG, JPEG, WebP, Ogg, MP3, M4A; no SVG or HTML), size limits per kind, random UUIDv7 storage keys, the original file name is dropped.
- **Pack builder:** file names must match `^[a-z0-9][a-z0-9._-]*\z`; the local reader refuses keys outside its root; packs are immutable (`pack_exists`).
- **AI features:** drafting output is parsed as JSON, capped at 256 KB, rejected if it contains URLs or `<`, rate-limited 10 per hour, never auto-saved. The prompt holds request fields only. TTS sends lesson prompt and caption text only. No child data goes to any provider.
- **Preview:** the kids `/preview` route accepts a message only from the configured admin origin and the opener window, validates with `lesson-schema`, and writes no progress.
- **Output:** no `dangerouslySetInnerHTML` in the apps.

## Findings
| # | Severity | Finding | Action |
|---|---|---|---|
| 1 | Medium | Uploads are type-checked but **not re-encoded** (policy: re-encode images and audio), so metadata or polyglot payloads pass through | Add re-encode with the image pipeline and ffmpeg before the R2 deploy (card with M4-08's real encoder) |
| 2 | Medium | The admin app has no `_headers` (CSP, `frame-ancestors 'none'`, `nosniff`, referrer policy) like the kids app | Add `apps/admin/public/_headers` before deploying the admin |
| 3 | Low | `PUT` lesson content checks only "JSON object ≤ 256 KB"; the URL and `<` filter exists only on the AI draft path. React escapes output and pack images must be flat names, so no injection path today | Reject URL-like and `<` strings in saved content too |
| 4 | Low | Pack files are written before the DB commit; a failed commit leaves orphan files (next publish overwrites) | Clean up on failure when R2 lands |
| 5 | Low | Staff refresh logic duplicates the parent one; refresh rows lost the parent FK | Fold in during M7 hardening |
| 6 | Info | Real LLM, TTS and R2 clients are not built, so their key handling is unreviewed | Review when the keys and clients are added |

No new child data is collected in M4.
