---
category: content
title: "Audio & voices"
status: decided
updated: 2026-12-23
related:
  - 03-content/lesson-pack-format.md
  - 04-architecture/data-model.md
---

# Audio & voices

**Decision:** both human-recorded and AI text-to-speech (TTS) voices. **The user chooses** the voice and English accent, or lets the system suggest one.

## Voice catalog
- A small list of named voices, e.g. *"Ms. Lan — Vietnamese, human"*, *"Emma — English UK, AI"*, *"Jack — English US, AI"*.
- Each voice has a `locale`, an `accent` (`en-US` / `en-GB`), a `kind` (`human` | `tts`) and a short **preview sample**.
- The MVP keeps the catalog small (1 VI voice, 1–2 EN voices per accent) so packs and TTS generation stay cheap.

## Choosing a voice
- In the child/parent settings: pick a voice per language **or** "Let DreamyLearn choose".
- **System suggestion:** based on UI language and region; prefers a human voice when the lesson has one; keeps **one English accent per child** for consistency.

## Fallback (never a broken lesson)
Chosen voice → another voice with the same accent → any voice → text only.

## Production
- Each audio slot in a lesson pack can have several voice variants per language.
- **TTS is generated once at publish time** (not at runtime), encoded to Opus (~24–32 kbps mono, AAC fallback for old iOS) and stored on R2. It costs nothing per play and works offline.
- Providers: Azure Speech or Google Cloud TTS free tiers (both have `vi-VN`, `en-US` and `en-GB` voices). None is chosen yet: see the [comparison](text-to-speech-options.md).
- Human recordings are uploaded in the CMS. The CMS shows which lessons still lack human audio, and publishing a new recording bumps the pack version.
- Who records the human voices is an [open question](../01-product/open-questions.md).
