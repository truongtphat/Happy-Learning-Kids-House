---
category: architecture
title: "Data model"
status: draft
updated: 2026-12-17
related:
  - 04-architecture/overview.md
  - 05-policies/child-safety-and-privacy.md
---

# Data model (PostgreSQL, MVP)

```
-- Accounts
parent_account    (id, email, password_hash, ui_locale, consent_at, created_at)
child_profile     (id, parent_id, nickname, avatar_id, birth_year, ui_locale,
                   voice_en_id?, voice_vi_id?, auto_voice bool, picture_pin_hash?, created_at)
staff_user        (id, email, password_hash, role: admin|author|reviewer)

-- Content structure
island            (id, slug, sort, color, name jsonb{en,vi}, status: live|coming_soon)
level             (id, island_id, sort, title jsonb)
lesson            (id, level_id, slug, sort, title jsonb {en,vi}, current_published_version?)  -- title feeds the public catalog
lesson_version    (id, lesson_id, version, content jsonb,
                   status: draft|in_review|published|archived,
                   author_id, reviewer_id?, review_note?, pack_url?, pack_hash?, published_at?)
media_asset       (id, r2_key, kind: image|audio, locale?, voice_id?, bytes, duration_ms?)
voice             (id, name, locale, accent?, kind: human|tts, tts_provider_voice?, sample_url, active)
curriculum_tag    (id, framework: vn-gdpt-2018|cambridge-yle, subject, grade_or_level, code, description jsonb)
lesson_curriculum (lesson_id, curriculum_tag_id)

-- Progress & rewards
progress_event    (id uuid [client-generated → idempotent], child_id, lesson_id, lesson_version,
                   activity_id?, type: started|answered|completed, payload jsonb, occurred_at, received_at)
lesson_progress   (child_id, lesson_id, best_stars, completed_at, attempts)   -- derived / upserted
reward            (id, slug, name jsonb, image)
child_reward      (child_id, reward_id, earned_at)
```

## Sync contract
- `POST /sync` sends a batch of `progress_event`s plus a `since` cursor and returns server-side `lesson_progress` and `child_reward` changes since that cursor.
- Events are idempotent by UUID, so sending the same batch twice is safe.
- Merge rules: `best_stars = max(...)`; a completion is never undone.

## Child data
Only the fields above are stored about a child: no email, photo or real name. See [child safety & privacy](../05-policies/child-safety-and-privacy.md).
