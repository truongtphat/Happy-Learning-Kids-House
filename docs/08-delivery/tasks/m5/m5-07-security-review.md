---
category: delivery
title: "M5-07 Security review (M5: content)"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 03-content/mvp-lesson-outline.md
id: M5-07
milestone: M5
feature: M5-FE
type: review
wave: 7
depends_on: [M5-06]
model: main
owns: []
---

# M5-07 Security review (M5: content)

## Goal
Review the M5 diff with the [security-review skill](../../../../.claude/skills/security-review/SKILL.md): `git diff main...HEAD`.

## Checks specific to M5
- Lessons and the review sheet contain no URL, `<`, email, phone number, child name or other PII.
- Art files are original, `.webp` only, no embedded metadata of the generator that names a person or account; log of prompts and tools kept ([content workflow](../../../03-content/content-workflow.md)).
- `content/art/` and `content/seed/` hold only the allowed extensions (the pack builder rejects others).
- The image picker only reads the media list; no new endpoint, no new token handling.
- The four scanners are clean.

## Report
Result, findings table (severity, finding, action), and update the milestone row in `docs/05-policies/security.md`.

## Result (2026-12-18)
**Pass.** No critical, high or medium findings. Scanners 4/4 clean (tracked secret files, gitleaks, `pnpm audit` high+, dotnet vulnerable packages).

| Severity | Finding | Action |
|---|---|---|
| Low | The content workflow asks for a log of prompts and tools for AI-generated images; none is recorded for the 38 lesson pictures | User adds a short note (tool, date, prompt style) to `docs/02-brand/` before launch |

Checked: seed JSON and catalog contain no URL, `<`, email, phone or long number; lesson folders hold only `.json` and `.webp`; all 38 `content/art` files are 512×512 with no EXIF, XMP or ICC; the image picker (`ImagePathField`) only calls the existing `listMedia`; no change under `api/` or `packages/`.
