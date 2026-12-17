---
category: delivery
title: "M5-07 Security review (M5: content)"
status: todo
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
