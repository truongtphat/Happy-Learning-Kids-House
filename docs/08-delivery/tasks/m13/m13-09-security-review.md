---
category: delivery
title: "M13-09 Security review"
status: in-progress
updated: 2026-12-24
related:
  - 08-delivery/m13-plan.md
  - 08-delivery/roadmap-tasks.md
id: M13-09
milestone: M13
feature: M13-REV
type: review
wave: 8
depends_on: [M13-08]
model: main
owns: [docs/05-policies/]
---

# M13-09 Security review

## Goal
Close M13 without an open finding above low.

## Check, besides the standard review
1. A scene can only name flat `.webp` files; no address, folder or script gets through the schema, the build or the loader.
2. The canvas, SVG and styles work under the current security headers; no rule is loosened.
3. No new data about the child: scenes and poses are not recorded.
4. Art: original, no brand or known character, prompts logged.
5. A new row in the security log.

## Report
**Pass on 2026-12-24, no open finding above low.** Done before M13-08, because that card waits for pictures; it adds no code, so only point 4 has to be repeated there.

1. Scene files: only flat `.webp` names. Folders, addresses, other endings and empty names are refused by the schema (tests), again when packs are built, and the loader validates once more and encodes each name.
2. Security headers are unchanged. The outfit is drawn on a canvas from our own pictures; there is no HTML from data.
3. Scenes, poses and outfits are not recorded; no new field about the child.
4. Art so far is the prototype's own: drawn backgrounds, and Nunu, bird, fish and ladybug from our logged pictures. **Repeat for the final art.**
5. Scanners 4/4 clean (secrets, history, `pnpm audit`, NuGet). Row added to the security log.

M16-15 was reviewed with it. Left as low: lesson content is fully checked only in the Studio until M16-02; wrong passwords inside the signed-in parent area keep their own limit of 10 a minute per account.
