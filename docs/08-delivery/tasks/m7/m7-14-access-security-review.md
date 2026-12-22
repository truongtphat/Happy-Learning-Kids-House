---
category: delivery
title: "M7-14 Security review of child access"
status: done
updated: 2026-12-22
related:
  - 01-product/child-access-spec.md
  - 08-delivery/roadmap-tasks.md
id: M7-14
milestone: M7
feature: M7-FD
type: review
wave: 9
depends_on: [M7-TB]
model: main
owns: [docs/05-policies/]
---

# M7-14 Security review of child access

## Scope
Everything new in M7-07 to M7-13, against [security](../../../05-policies/security.md) §2, plus the privacy notice.

## Report
Pass: scanners 4/4 clean, no critical or high findings.

- **Access control:** every adult endpoint loads the child by id and signed-in parent (404 otherwise). The device cookie works only on `/device` and only for its own child.
- **Link codes:** random, one use (the delete decides a race), 10 minutes, hashed, limited to 10 tries a minute per address. The code sits after `#` and leaves the address bar at once. Linking always needs a tap.
- **Passwords and PIN:** opening access and setting the PIN need the password and are rate limited. A wrong password is never retried automatically.
- **Child data:** new data is in the notice, the download and the deletion. No names of devices are stored, only their kind.
- **New dependency:** `uqr` 0.1.3 (MIT, no dependencies), loaded only in the parent area; the code is drawn as an SVG path, without HTML injection.

| Finding | Severity | Decision |
|---|---|---|
| The device checks the PIN, not the server. Someone who can call the API with that device's cookie can renew for up to a week at a time without it | Low | Accepted: such renewals are shown to the adult, who can end access or disconnect the device |
| The PIN hash is on the child's device; 6 digits can be guessed with technical skill | Low | Accepted: slow hash, and the PIN can only renew |
| Clearing cookies but not other site data leaves a linked device that no longer syncs | Low | Open it again with a new code |
