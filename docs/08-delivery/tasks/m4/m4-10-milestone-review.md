---
category: delivery
title: "M4-10 Milestone review (M4: CMS)"
status: done
updated: 2026-12-17
related:
  - 08-delivery/roadmap-tasks.md
  - 08-delivery/tasks/m4/m4-11-security-review.md
id: M4-10
milestone: M4
feature: M4-FG
type: review
wave: 12
depends_on: [M4-11]
model: main
owns: []
---

# M4-10 Milestone review (M4: CMS)

## Delivered
Staff auth and roles, lesson versions and review workflow, media upload, voice catalog, TTS service, AI draft endpoint, pack builder and publish, admin app (shell, lessons, voices, media, per-template editor with live schema validation), and the in-player preview. Gates M4-TB…M4-TE and the security review ([M4-11](m4-11-security-review.md)) are green. A hand review of the running app followed ([run-local skill](../../../../.claude/skills/run-local/SKILL.md)).

## Checks
- **Rules (`project-rules`):** no new or changed user rules this milestone; AGENTS.md unchanged.
- **Skills (`skill-upkeep`):** created `run-local` (starting the stack by hand was done twice); `api-feature` was used for every API card and still matches. The `release` skill stays waiting for M3-11.
- **Docs:** status, roadmap, security log and skills registry updated; docs check passes.
- **Cleanup:** merged agent worktrees and temp branches removed with `cleanup.py --apply`; scratch database `dreamylearn_review` is the only leftover (local, safe to drop).

## Carried forward (not blocking M5 start)
| Item | Where |
|---|---|
| Re-encode uploads; admin `_headers` (CSP) | before deploy (medium, M4-11) |
| Image picker (content references the stored `{guid}.{ext}` name); `IMediaStorage.OpenReadAsync` | with R2 / M5 authoring |
| Real LLM, TTS (+ffmpeg) and R2 clients | need the user's provider keys (M3-10) |
| M3-11 deploy, M3-12 review, merge to `main` | after M3-10 |
| Admin VI strings are unreviewed machine text; media list lacks `locale` | M5-05 / follow-up |
| Server-side URL/`<` filter on saved content; orphan pack files | low |

## M5 plan
M5-01 (curriculum codes) is carded now ([card](../m5/m5-01-curriculum-codes.md)). M5-02 outlines follow it. Authoring (M5-03) needs the image picker or uploaded media first, so card that picker before M5-03.
