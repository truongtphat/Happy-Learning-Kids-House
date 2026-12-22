---
category: content
title: "Bilingual model (EN + VI)"
status: decided
updated: 2026-12-22
related:
  - 03-content/audio-and-voices.md
  - 03-content/lesson-pack-format.md
---

# Bilingual model (EN + VI)

- **English is the default.** The language is set per child profile and the parent can switch it.
- **UI strings:** i18next resource files `en.json` / `vi.json`. No hard-coded user-facing text anywhere.
- **Lesson text:** every human-facing string is `{ "en": "...", "vi": "..." }` (see [lesson pack format](lesson-pack-format.md)).
- **Language Island** teaches **English**. The *target content* (letters, words, phonics) is always English; only the *instructions and hints* follow the UI language. A Vietnamese child hears *"Chạm vào chữ A"* with English "A" audio.
- **Math Island:** the whole lesson (instructions and spoken numbers) exists in both languages.
- **Fonts** must render Vietnamese diacritics (Baloo 2 + Nunito, self-hosted subsets with Vietnamese glyphs).
- Machine translations must be reviewed by a human before publishing (see [content workflow](content-workflow.md)).

## Vietnamese wording
- Speaking to the child: "con", never "em". Speaking to an adult about their child: "bé"; to the adult: "bạn".
- Avatar: "ảnh đại diện".
