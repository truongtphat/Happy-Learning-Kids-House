---
category: delivery
title: "M1-08 Security review"
status: todo
updated: 2026-12-15
related:
  - 05-policies/security.md
  - 08-delivery/roadmap-tasks.md
id: M1-08
milestone: M1
feature: M1-REVIEW
type: review
wave: 4
depends_on: [M1-TA, M1-TB]
model: main
owns: [docs/05-policies/security.md]
---

# M1-08 Security review (light)

## Goal
Confirm M1 added no secrets, no vulnerable dependencies, and no leaky image metadata.

## Steps
1. Follow the `security-review` skill (`security_scan.py` must print `OK`).
2. M1 checks:
   - `sharp` and `tsx` pass `pnpm audit`; `@dreamylearn/image-pipeline` is not imported by any app (tooling only).
   - Image pipeline output has no EXIF/GPS (M1-TA #6 and the `strips metadata` test).
   - Committed art in `docs/02-brand/assets/` carries no personal metadata: check with `sharp(<file>).metadata()` (`exif`, `xmp`, `iptc` absent) or strip it.
   - Kids screens add no external links, trackers or network calls (`grep -rEn "https?://" apps/kids/src`).
3. Add a review row to the log in `docs/05-policies/security.md`.

## Acceptance criteria
- [ ] `security_scan.py` prints `OK`
- [ ] No critical/high findings open
- [ ] Review row added

## Report (filled in by the reviewer)
- **Summary:**
- **Findings (severity → status):**
