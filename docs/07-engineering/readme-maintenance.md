---
category: engineering
title: "README maintenance after each milestone"
status: decided
updated: 2026-12-17
related:
  - 08-delivery/execution-model.md
  - 05-policies/security.md
---

# README maintenance after each milestone

**Rule:** the milestone review card ends with a README pass. The root `README.md` is the project's front door, so it must show what works **now**, with at least one fresh picture.

## What to update
1. **Highlights:** only features that exist and work; planned ones are marked "planned" or left out.
2. **AI factor:** keep it current (drafting, voices, art, agents). Describe what is built, not what is hoped for.
3. **Media:** add or refresh at least one image or short GIF that shows the milestone's result (a screen, a flow, the admin editor). Replace outdated pictures instead of piling them up.
4. **Status line:** the current milestone and what is next, linking [status](../08-delivery/status.md).

## Media rules
- Files live in `docs/readme-media/`, referenced with relative paths and meaningful alt text.
- Size: images ≤ 300 KB (WebP or PNG, ≤ 1200 px wide); GIFs ≤ 2 MB, ≤ 10 s, ≤ 640 px wide. Resize master art first, never commit the multi-MB originals to the README.
- Real app screens come from the running app ([run-local skill](../../.claude/skills/run-local/SKILL.md)) with seed data and a throwaway database. Playwright can capture screenshots (`ux-review` skill, `screens.mjs`).
- No real child names, emails, tokens or private URLs in any picture. Art follows the [no copied IP](../../AGENTS.md) rule.

## Who and when
The orchestrator does it in the milestone review (the review card lists it); `check` = the README has no broken relative link and the newest image is not older than the previous milestone. Update the README in the same PR as the merge to `main`.
