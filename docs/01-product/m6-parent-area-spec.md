---
category: product
title: "M6 parent area spec"
status: decided
updated: 2026-12-22
related:
  - 01-product/mvp-scope-and-roadmap.md
  - 04-architecture/data-model.md
  - 05-policies/child-safety-and-privacy.md
  - 08-delivery/roadmap-tasks.md
---

# M6 parent area spec

What M6 builds and the rules the cards follow. Decisions of 2026-12-18 are in the [decision log](../06-decisions/decision-log.md).

## Daily play time (feeds the dashboard and the time limit)
- The kids app already counts play time on the device ([eye-health](../05-policies/child-safety-and-privacy.md)). New: one number per child per day, `playSeconds`, is sent with `/sync`.
- Server table `child_play_day (child_id, day date, seconds int, updated_at)`, primary key `(child_id, day)`. A sync stores `max(existing, sent)` so retries and two devices never lower it. `seconds` is 0–86400; `day` is the date on the device (UTC today +1 day at most) and not older than 400 days.
- It is first-party, aggregate and per child: no new personal data. It is included in the export and removed with the account.

## Rewards: star milestones and stickers
Four original stickers, shown by the app as soon as a lesson earns them (also offline) and recorded by the server during `/sync`, never taken back, no streaks or leaderboards.

| Slug | Earned when |
|---|---|
| `first-lesson` | the child has 1 completed lesson |
| `five-lessons` | 5 completed lessons |
| `ten-lessons` | 10 completed lessons |
| `three-stars` | any lesson has 3 best stars |

Rows go to `reward` (seeded by a migration, names `{en, vi}`, `image` = `<slug>.webp`) and `child_reward`. The sticker pictures are Nunu poses (`features/rewards/rewards.ts` in the kids app). The app and the server have the same rules (`reward-rules.ts`, `RewardRules.cs`): change both together.

## Parent dashboard
`GET /children/{id}/summary` (own children only):
- `totals`: lessons completed, total best stars, total attempts;
- `playDays`: the 7 days up to the parent's local date (`?today=`, UTC when missing or impossible), always 7 entries (`date`, `seconds`), zeros where nothing was played;
- `skills`: per curriculum tag the child's lessons touch: `framework`, `code`, `lessonsCompleted`, `lessonsTotal` (published lessons carrying the tag);
- `recent`: the last 5 completed lessons (`lessonId`, `stars`, `completedAt`).
The screen shows minutes per day, lessons and stars, and skills as "x of y lessons"; calm wording, no ranking or comparison between children.

## Settings (parent area, behind the parent gate)
Language (EN/VI), voice and accent per child (existing profile fields), **daily time limit** per child (off, 15, 30, 45, 60 minutes; kept on the child's profile, synced to every device and applied there, also offline), data export, delete account. The time limit never cuts a lesson mid-way: at the limit the child finishes the current activity, then sees a kind "see you tomorrow" screen.

## Data export and delete
- `GET /account/export` returns one JSON document: account (email, locale, consent time; never the password hash), children (no PIN hash), lesson progress, play days, rewards.
- `DELETE /account` with the current password in the body deletes the account; children, progress events, progress, play days and rewards go with it (cascade) and refresh tokens are revoked.

## Privacy text
EN and VI privacy notice and sign-up consent text plus a legal checklist, written as a doc under `docs/05-policies/`. Not legal advice: a professional reviews it before launch.

## Parent landing page
A static, no-script page in `apps/landing` (own build, own Cloudflare Pages project): what DreamyLearn is, how it keeps children safe, EN and VI, a link to the privacy notice. No tracking.
