---
category: delivery
title: "M9-07 Security review"
status: done
updated: 2026-12-23
related:
  - 02-brand/redesign-plan.md
  - 08-delivery/roadmap-tasks.md
id: M9-07
milestone: M9
feature: M9-REV
type: review
wave: 5
depends_on: [M9-TA]
model: main
owns: []
---

# M9-07 Security review

## Goal
Run the `security-review` skill on the M9 changes. Look closely at:
- the parent gate, sign-in, passes and PIN screens: same checks as before, only a new look;
- stickers worked out on the device: display only, the server never trusts them;
- no new data stored or sent, no change to the CSP, no unsafe HTML in the map or the path.

## Report
Pass, 2026-12-23. 4/4 scanners clean (tracked secret files, gitleaks, `pnpm audit` high+, .NET packages). No new dependency, no change to the API or the CSP, no HTML injection sink, external URL or new browser storage.

- **Gate, sign-in, passes, PIN:** the code that checks and saves is not touched; only the screens around it changed. The consent text and `consent-version.ts` are the same as on `main`. Changing the end date on the Progress page uses the same form and still asks for the password.
- **Requests:** Progress also reads the child's pass, an existing endpoint that checks the parent.
- **Stickers:** worked out on the device for display only and never sent; the server keeps giving them by its own rules.
- **Map and path:** drawn with React elements and numbers from the code, no HTML strings.

No findings.
