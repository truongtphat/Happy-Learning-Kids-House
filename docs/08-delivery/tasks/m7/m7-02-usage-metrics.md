---
category: delivery
title: "M7-02 First-party anonymous usage metrics"
status: blocked
updated: 2026-12-21
related:
  - 08-delivery/pilot-plan.md
  - 05-policies/child-safety-and-privacy.md
  - 05-policies/privacy-notice.md
  - 08-delivery/roadmap-tasks.md
id: M7-02
milestone: M7
feature: M7-FA
type: build
wave: 1
depends_on: [M3-11]
model: haiku
owns: []
---

# M7-02 First-party anonymous usage metrics

> **Draft.** This is a design card, not yet Haiku-ready. When the open decisions are answered, split it into an API card and a kids-app card with exact files, as the M6 cards do. The code can be built before the app is deployed; only checking the numbers needs M3-11.

## Goal
Show, during the pilot ([plan](../../pilot-plan.md#usage-metrics-m7-02)), what children actually do: lessons started and completed, activity retries, sessions, device class and load time. First-party, anonymous, aggregate only ([policy](../../../05-policies/child-safety-and-privacy.md)): no child or parent identity, no third-party SDK, no cross-site tracking.

## What the existing data already answers
Per pilot family (known by the user, not anonymous): lessons completed, stars and days played already live in `lesson_progress` and `child_play_day` through sync. So "did the family come back in the week" needs **no new collection**. M7-02 only adds what sync does not have: retries per activity type, device class, load time and sessions that never reach a sync.

## Proposed design
**What is counted** (a fixed allow-list, nothing free-form):

| Counter name | Bucket (optional) | Meaning |
|---|---|---|
| `session_start` | – | the kids app opened |
| `lesson_start` / `lesson_complete` | – | a lesson began / reached the completion screen |
| `activity_retry` | activity type (`tap-choice`, `listen-and-pick`, `drag-match`, `sequence`, `count-objects`) | a wrong answer, to find activities that cause repeated failures |
| `load_time` | `<1s`, `1-3s`, `3-6s`, `>6s` | time to first interactive screen |

Every counter also carries only two attributes: the UTC **day** and the **device class** (`phone`, `tablet`, `desktop`, derived from viewport width; never the user agent string).

**Never collected:** child or parent id, lesson id with a child, IP address, user agent, language preference, timestamps finer than a day, anything from the child's answers.

**API (`api/src/DreamyLearn.Api/Features/Metrics/`)**
- `POST /metrics`, anonymous (no bearer token, so nothing links a request to an account). Body: `{ counters: [{ name, bucket?, device, day, count }] }`.
- Strict validation: name, bucket and device from the allow-lists; `day` is today ±1 (UTC); `count` 1–500; at most 20 counters per request; tight rate limit per IP using the existing limiter (the IP is used for limiting only and never stored).
- Storage: one table `metric_counter (day, name, bucket, device, count)` with a unique key on the first four columns; the endpoint upserts and adds `count`. No row ever refers to an account.
- Staff read: `GET /admin/metrics?from=&to=` (staff only) returns the table as JSON. Pilot-sized: a simple table in the admin app is enough; a SQL query is acceptable for the first pilot.
- Retention: delete rows older than 400 days (a small hosted job, or by hand at first).

**Kids app (`apps/kids/src/features/metrics/`)**
- A tiny collector keeps counters in memory and `localStorage` (a plain object, no ids) and flushes them with `fetch` when the app is online and visible, at most once a minute, and on `visibilitychange`. Offline never blocks play: a failed flush keeps the counters for the next try ([offline-first rule](../../../../AGENTS.md)).
- Hooks only at existing points (app start, lesson player start and completion, wrong answer, first render timing); no new screen and no new JS dependency (budget: kids initial JS ≤ 150 KB).
- Lazy-loaded where possible so it stays out of the first-screen bundle.

**Privacy notice:** add one plain sentence to [privacy-notice.md](../../../05-policies/privacy-notice.md) saying the app counts anonymous totals (like "lessons finished today on phones") that cannot be traced to a child or account.

## Open decisions (ask the user)
1. **Opt-in or always on?** Always on is simpler and is anonymous, aggregate data; a parent-gate toggle ("Share anonymous usage") is friendlier but fewer families will turn it on. The lawyer may have a view.
2. **Is a `load_time` metric worth it** next to the 3G perf test already in e2e? It shows real devices, which e2e cannot.
3. **Admin screen or SQL?** A screen is nicer to read but adds an admin card; SQL is enough for 5–10 families.
4. **Retention:** 400 days is a guess.

## Out of scope
Session replay, funnels per user, A/B tests, any third-party tool, per-child analytics (the parent dashboard already shows a child's own progress).

## Tests (when carded)
API: allow-list and range validation, upsert adds counts, anonymous access works and an invalid payload is rejected with 400, no account columns exist, rate limit. Kids: flush batching and retry after failure, nothing sent when offline, no identifiers in the request body (assert the exact keys).

## Report
Not started.
