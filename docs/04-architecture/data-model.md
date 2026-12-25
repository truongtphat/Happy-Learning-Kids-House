---
category: architecture
title: "Data model"
status: living
updated: 2026-12-25
related:
  - 04-architecture/overview.md
  - 04-architecture/database-design.md
  - 05-policies/child-safety-and-privacy.md
---

# Data model (PostgreSQL, MVP)

Rules for tables, indexes and queries: [database design](database-design.md).

## Relations
Family data. Deleting a parent deletes everything below it, in the database itself.

**Access and linked devices**

```mermaid
erDiagram
  direction LR
  parent_account ||--o{ child_profile : has
  child_profile ||--o{ access_pass : "may play until"
  child_profile ||--o{ device_link : "plays on"
  child_profile ||--o{ device_link_code : "is linked with"
```

**Results and time**

```mermaid
erDiagram
  direction LR
  child_profile ||--o{ progress_event : answers
  child_profile ||--o{ lesson_progress : "best result"
  child_profile ||--o{ lesson_practice : "time and first tries"
  child_profile ||--o{ child_play_day : "time per day"
  child_profile ||--o{ child_reward : earned
  progress_event }o--|| lesson : about
  lesson_progress }o--|| lesson : about
  lesson_practice }o--|| lesson : about
  child_reward }o--|| reward : is
```

**Learning paths**

```mermaid
erDiagram
  direction LR
  parent_account ||--o{ learning_path : makes
  learning_path ||--o{ learning_path_item : contains
  learning_path_item }o--|| lesson : is
  learning_path ||--o{ learning_path_child : "given to"
  learning_path_child |o--|| child_profile : "one per child"
```

Content. A row that is in use cannot be deleted.

```mermaid
erDiagram
  island ||--o{ level : has
  level ||--o{ lesson : has
  lesson ||--o{ lesson_version : "content of"
  staff_user |o--o{ lesson_version : "writes, reviews"
  lesson ||--o{ lesson_curriculum : teaches
  curriculum_tag ||--o{ lesson_curriculum : "is taught by"
  voice |o--o{ media_asset : speaks
  staff_user ||--o{ picture_upload : "may send"
  media_asset ||--o{ coloring_page : "is the picture of"
  scene ||--o{ scene_version : "published as"
  scene |o--o{ island : "is shown on"
  scene |o--o{ lesson : "is shown in"
  voice |o--o{ child_profile : "is chosen by"
```

Without relations: `art_kit`, the one row of crayons, and `metric_counter` on purpose, so totals cannot lead to a person. `refresh_token` belongs to a parent **or** a member of staff, so the database cannot check it ([exception](database-design.md#techniques-in-use)).

## Tables
```
-- Accounts
parent_account    (id, email, password_hash, ui_locale, consent_at, consent_version,
                   grown_up_pin_hash?, created_at)
refresh_token     (id, parent_id [account id], account_kind: parent|staff, family_id, token_hash,
                   created_at, expires_at, used_at?, revoked_at?)
child_profile     (id, parent_id, nickname, avatar_id, birth_year, ui_locale,
                   voice_en_id?, voice_vi_id?, auto_voice bool, daily_limit_minutes, picture_pin_hash?, created_at)
staff_user        (id, email?, password_hash?, role: admin|author|reviewer|contributor|guest, session_round, name?, areas text[], access_state?: waiting|approved|declined|paused, reason?, note?, terms_version?, check_word?, check_misses, requested_at?, decided_at?)   -- `session_round` goes up when all sessions end, so older access tokens stop working at once; only a guest has no email and password; contributors and guests always have a state (both checked by the database)
guest_key         (id, staff_id, hash, created_at, expires_at, last_used_at?, ended_at?)   -- SHA-256 of the key, which is shown once
password_reset    (hash, staff_id, expires_at, used_at?)   -- one-time link for contributors
security_event    (id, at, kind, staff_id?, by_id?, detail?)   -- codes only; no foreign keys, so the log outlives an account
second_step       (staff_id, secret?, pending_secret?, last_used_step)   -- secrets encrypted (AES-GCM) with a key that is not in the database; pending until a first code was typed
recovery_code     (hash, staff_id)   -- deleted when used
known_computer    (hash, staff_id, expires_at)   -- "remember this computer", 30 days
ai_connect_request (id, tool_id, query, expires_at, staff_id?, is_allowed?, answer_hash?, used_at?)   -- an AI tool waits for "Allow": 10 minutes, one answer, used once
ai_tool           (id, client_id [unique], display_name, redirect_uris, permissions, …)   -- copy of the fixed list `KnownAiTools`. This and the next three are the tables of OpenIddict under our names
ai_connection     (id, application_id, subject [staff id], status, creation_date, …)   -- one per "Allow"; every token belongs to one and ends with it
ai_token          (id, application_id, authorization_id, reference_id [unique, hashed], payload [encrypted], status, expiration_date, …)
ai_scope          (id, name, …)   -- comes with the package, stays empty
ai_call           (id, at, staff_id, client, tool, outcome: Done|Problem|Refused|Failed, code?, duration_ms, request_bytes, answer_bytes, item_id?)   -- one per call, 90 days. code: the first problem in the content, else of the call. Never what was written or asked
ai_usage_day      (day, staff_id, client, tool, calls, problems, refused, failed, total_ms)   -- key: the first four; totals, 400 days
ai_call_count     (who, window: Minute|Day|Refused, starts_at, calls)   -- key: the first three; only for limits, 2 days. who: person, connection, or zeros for everyone together
ai_settings       (id, access_on, requests_on)   -- one row; without it AI access is off

-- Content structure
island            (id, slug, sort, color, name jsonb{en,vi}, status: live|coming_soon, scene_id?)
level             (id, island_id, sort, title jsonb, content_language: en|vi|null)
lesson            (id, level_id, slug [unique in the whole app], sort, title jsonb {en,vi}, current_published_version?, scene_id?)  -- title feeds the public catalog; scene_id empty: the scene of the island
lesson_version    (id, lesson_id, version, content jsonb,
                   status: draft|in_review|published|archived,
                   author_id, reviewer_id?, review_note?, sent_at?, made_with? [name of the AI tool, later versions inherit it], pack_url?, pack_hash?, published_at?)
media_asset       (id, r2_key, name?, kind: image|audio, locale?, voice_id?, bytes, duration_ms?, owner_id?, uploaded_at?, made_with?, source?, drawn_with?)   -- source, drawn_with: where an upload comes from and what drew it, in the words of its maker, for the review; owner_id: an upload by an AI tool that only its maker may use; empty: it is in the library
picture_upload    (id, hash [unique], staff_id, name, use: Lesson|Coloring|Background|Friend, source, drawn_with, made_with, expires_at, used_at?)   -- permission for one picture, 10 minutes, one use; only the hash of its address is stored
content_proposal  (id, kind: scene|coloring-picture|crayons|level|idea, title, content_json jsonb, based_on?, status: open|accepted|declined|withdrawn, note?, staff_id, made_with, created_at, updated_at, decided_at?, made_id?)   -- everything an AI tool makes except lessons. based_on: what its maker saw (version, time or order), to notice something newer; made_id: the draft it became
coloring_page     (id, name jsonb {en,vi}, theme, media_id, shown, sort, updated_at)   -- pictures of the Art corner; at most 60
art_kit           (id = 1, boxes jsonb, sizes jsonb, updated_at, published_at?, published_json?)   -- one row: crayons always change together; published_json is what children have now
scene             (id, slug [unique], name jsonb {en,vi}, archived, current_published_version?, draft jsonb, draft_updated_at, created_at)   -- one draft per scene; at most 200
scene_version     (scene_id, version, content jsonb, published_at)   -- key: scene_id, version; the published scene.json, never changed. "Changed since publishing" is not stored: the draft differs from the current version
voice             (id, name, locale, accent?, kind: human|tts, tts_provider_voice?, sample_url, active)
curriculum_tag    (id, framework: vn-gdpt-2018|cambridge-yle, subject, grade_or_level, code, description jsonb: name {en, vi})  -- unique: framework, code; from content/goals.json
lesson_curriculum (lesson_id, curriculum_tag_id)

-- Progress & rewards
progress_event    (id uuid [client-generated → idempotent], child_id, lesson_id, lesson_version,
                   activity_id?, type: started|answered|completed, payload jsonb, occurred_at, received_at)
lesson_progress   (child_id, lesson_id, best_stars, completed_at, attempts, updated_at)   -- derived / upserted
reward            (id, slug, name jsonb, image)
child_reward      (child_id, reward_id, earned_at)
lesson_practice   (child_id, lesson_id, visits, seconds, questions, first_try_correct, last_played_at)   -- for the adult only, never sent to devices; seconds empty: no time known
child_play_day    (child_id, day, source_id, seconds, art_seconds, drawings, updated_at)   -- source_id: random number per child and device

-- Learning paths: published lessons a parent put in order
learning_path      (id, parent_id, title, created_at, updated_at)
learning_path_item (path_id, position, lesson_id)
learning_path_child (child_id, path_id, given_at)   -- key child_id: one path per child at a time

-- Access and linked devices
access_pass       (id, child_id, created_at, ends_at, ended_at?, renewed_on_device)
device_link       (id, child_id, token_hash, device_kind: phone|tablet|desktop, linked_at, last_seen_at)
device_link_code  (id, child_id, code_hash, expires_at)

-- Anonymous usage totals: never linked to an account, child or device; rows older than 400 days are deleted
metric_counter    (day, name, bucket, device: phone|tablet|desktop, count)
```

## How long rows live
| Table | Deleted |
|---|---|
| Family data | With the child or account |
| `refresh_token` | With the account, or by the daily cleanup one day after they expire. Used ones stay until then: they show that a session was copied |
| `device_link_code` | When used, or when a new code is made |
| `metric_counter` | After 400 days |
| `progress_event` | Never, not decided ([question 10](../01-product/open-questions.md)) |
| `lesson_version` | Never: progress refers to its number |
| `picture_upload` | By the daily cleanup after they expire |
| `media_asset` | Uploads by AI tools that nothing uses, after 30 days, with their file. The library never |

## Sync contract
- `POST /sync` stores a batch of `progress_event`s for one child, merges them into `lesson_progress`, and returns that child's `lesson_progress` and `child_reward` rows changed since a `since` cursor.
- Each event is stored once by its UUID. A retried event is skipped silently; an id that belongs to another child is rejected.
- Merge rules: `best_stars` is the max and never decreases; `completed_at` is the earliest completion and is never undone; `attempts` counts new completions.
- Play time comes as `playTime`: the device's `sourceId`, its own date, and seconds for up to 31 days, so days played offline arrive later. Per child, day and source the larger number is kept; sources are added up. An impossible day is skipped and never fails the sync.
- `playedElsewhere` returns today's time on the child's other devices, for the daily limit.
- `path` is the child's whole learning path (`id`, `title`, `lessonIds`) or `null`. Lessons that are no longer published are left out.
- Rows are returned when `updated_at >= since` (inclusive), so clients merge idempotently.

## Child data
Only the fields above are stored about a child: no email, photo or real name. See [child safety & privacy](../05-policies/child-safety-and-privacy.md).
