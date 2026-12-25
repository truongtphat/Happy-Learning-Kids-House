---
category: content
title: "Lesson pack format"
status: draft
updated: 2026-12-25
related:
  - 03-content/audio-and-voices.md
  - 03-content/curriculum.md
  - 04-architecture/overview.md
---

# Lesson pack format (draft, schema v1)

A published lesson becomes an immutable, versioned **lesson pack** on R2/CDN: `packs/{lessonId}/v{n}/`. The pack holds `lesson.json` plus its images and audio. The source of truth for the format is `packages/lesson-schema` (JSON Schema + TS types), validated in the CMS, the API and the player.

## Example

```jsonc
// packs/{lessonId}/v3/lesson.json
{
  "schemaVersion": 1,
  "lessonId": "lang-alpha-01",
  "island": "language",
  "level": 1,
  "objective": { "en": "Recognize letters A–E", "vi": "Nhận biết chữ A–E" },
  "estimatedMinutes": 4,
  "curriculum": [
    { "framework": "cambridge-yle", "level": "pre-a1-starters", "code": "alphabet" },
    { "framework": "vn-gdpt-2018", "subject": "english", "grade": 1, "code": "TBD" }
  ],
  "activities": [
    {
      "id": "a1",
      "type": "listen-and-pick",
      "prompt": { "en": "Tap the letter you hear", "vi": "Chạm vào chữ con nghe thấy" },
      "promptAudio": {
        "en": { "voice-emma-gb": "a1-prompt-en-emma.webm", "voice-jack-us": "a1-prompt-en-jack.webm" },
        "vi": { "voice-lan-vi": "a1-prompt-vi-lan.webm" }
      },
      "targetAudio": { "en": { "voice-emma-gb": "letter-b-emma.webm" } },
      "choices": [
        { "id": "c1", "image": "letter-a.webp", "label": "A" },
        { "id": "c2", "image": "letter-b.webp", "label": "B", "correct": true },
        { "id": "c3", "image": "letter-c.webp", "label": "C" }
      ],
      "feedback": {
        "correct": { "en": "Great job!", "vi": "Giỏi quá!" },
        "retry":   { "en": "Let's try again!", "vi": "Mình thử lại nhé!" }
      }
    }
  ],
  "rewards": { "stars": 3, "xp": 20 }
}
```

`contentLanguage` (`"en"` or `"vi"`, optional) names the language a lesson teaches in, the same as its level in `catalog.json`; see the [bilingual model](bilingual-model.md).

- Audio is keyed by **voice id** from the [voice catalog](audio-and-voices.md), so the player can apply the user's choice and fallback order.
- The pack manifest lists files per language and voice, so a device downloads **only the variants it needs**.
- Size budget: ≤ 800 KB per pack (typically 300–500 KB) for one language and voice.

## Question formats (reusable across islands)
1. **listen-and-pick**: hear a word, letter or number and tap the right picture
2. **tap-choice**: a question with 2–4 picture or text choices
3. **drag-match**: drag items onto matching targets (word↔picture, number↔dots)
4. **count-objects**: count items and pick or enter the number
5. **sequence**: put 3–5 items in order (letters, numbers, story steps)
6. **multi-choice**: a question with several right answers ("Tap all the fruits.")
7. **sort-groups**: put things into 2 or 3 named groups (animals and food)
8. **fill-blank**: put words or letters into the blanks of a sentence, or type a number on the number pad
9. **short-answer**: type one or two words, or answer in own words without right or wrong

New content means new data, not new code. Add a template only when a lesson truly needs one.

### Mix of formats in a lesson
- **At most four formats in one lesson**, so that children do not learn a new way of answering with every question. `lang-words-06` has five from before the rule and keeps them.
- **At most one short answer, as the last or second last question:** typing is the hardest way to answer.

The content tests enforce both for our lessons; the Studio only advises, and never blocks a review.

## Template fields (schema v1)
Every activity has `id`, `type`, `prompt` (`{en, vi}`), optional `promptAudio`, optional `hint` (shown after the 2nd wrong try), optional `thinkingPose` (what Nunu does while the child thinks: `think`, `listen`, `look`, `count`, `carry`, `arrange`, `point`; left out, or without a picture yet, Nunu does what fits the activity) and `feedback.correct` / `feedback.retry`.

An **item** (a choice, a drag item or target, a sequence item, the counted object) has a `label` (plain text for target content such as "B", or `{en, vi}`), plus an optional `image` (a file in the pack) or `symbol` (one emoji, or a group to count such as `🍎🍎`; a space starts a new line: `🐟 🐟🐟🐟`; for seed content without art). The label is the accessible name; `hideLabel: true` shows only the picture.

| Type | Extra fields | Answer is right when |
|---|---|---|
| `listen-and-pick` | `targetAudio`, `targetCaption` (shown when there is no audio), `choices` (2–4) | the one `correct` choice is picked |
| `tap-choice` | `choices` (2–4) | the one `correct` choice is picked |
| `drag-match` | `pairs` (2–4 of `{ id, item, target }`) | every item is on its own target |
| `count-objects` | `object` (item), `count` (1–10), `choices` (2–4 numbers, including `count`) | `count` is picked |
| `sequence` | `items` (3–5, in the right order; the player shuffles them) | the items are placed in the listed order |
| `multi-choice` | `choices` (3–6; at least 2 `correct`, at least 1 not) | every `correct` choice is picked and no other. After a wrong try the wrong ones are marked, or the app says how many are missing |
| `sort-groups` | `groups` (2–3 of `{ id, label }`), `items` (3–8, each with the id of its `group`; no group stays empty) | every item is in its group. After a wrong try only the wrong ones are marked |
| `fill-blank` | `input` (`words`, `letters`, `number`), optional `image`, `text` with each blank as `{id}`, `blanks` (1–3 of `{ id, answer }`), `extra` (wrong tiles; 2–6 tiles in all). Each blank is in the text once **in each language**; the order may differ. `letters`: one letter per tile, with its marks. `number`: one blank, 0–999, no `extra` | every blank has its answer in the language shown. Texts are compared, so equal tiles may swap; numbers by value (`012` is 12). After a wrong try only the wrong ones are marked |
| `short-answer` | optional `image`, and either `accepted` (`{ en, vi }`, 1–8 answers of up to 40 letters each) or `sample` (`{ en, vi }`, up to 60 letters: own words) | the text equals an accepted answer of the language shown; capitals, extra spaces, a stop at the end and the place of a tone (`hòa`, `hoà`) do not matter, marks do. **Own words** are never wrong, earn no star and are never saved or sent; a lesson needs at least one other question |

## Pack manifest and catalog
- `packs/{lessonId}/v{n}/manifest.json`: `{ schemaVersion, lessonId, version, files: [{ path, bytes, kind: lesson|image|audio, lang?, voiceId? }] }`. Paths are flat file names (no folders, no `..`); audio files name their `lang` and `voiceId`, so the player downloads only its variants.
- `packs/catalog.json`: islands in map order, each `{ id, status: live|coming_soon, levels: [{ id, title, lessons: [{ lessonId, version, title }] }] }`. Lessons are immutable, so a new version means a new folder and a catalog bump.
- **Unknown language:** an app that was not updated leaves out a level (`contentLanguage`) or sound file (`lang`) in a language it does not know and keeps the rest; an island without any level left shows as coming soon. Only the kids app is tolerant: building packs, the Studio and the API refuse an unknown language.
- An island or a lesson in the catalog may name a `scene`: `{ sceneId, version }`. The lesson's scene wins over the island's; without one the lesson has the plain screen. Changing a scene never changes a lesson pack.
- Until the CMS publishes to R2, `pnpm --filter @dreamylearn/content build-packs` builds both from `content/seed/` and `content/catalog.json` into `apps/kids/public/packs/` (git-ignored).

## Scenes
A scene is the calm picture around a lesson: data, never code. It lives in `packs/scenes/{sceneId}/v{n}/` and never changes after it is built. Source of truth: `packages/lesson-schema/src/scene.ts`; example in `src/testing/build-scene.ts`.

| Field | Meaning |
|---|---|
| `sceneId`, `name` | Lowercase letters, digits, hyphens, up to 40; name `{ en, vi }` |
| `background` | One flat `.webp` file, as all pictures here |
| `outfit` | Nunu's `head` item (`none`, `leaf-crown`, `diving-mask`, `astronaut-visor`, `flower-wreath`, `straw-hat`, `explorer-hat`, `glasses`, `party-hat`), `scarf` and `backpack` color, from fixed lists |
| `friends` | Up to 6: `image`, `place`, optional `phonePlace` (left out: hidden on phones), `turn`, `flip`, `move` |
| `cheer` | After a right answer: `kind` (`none`, `petals`, `bubbles`, `stars`, `leaves`), and optionally `crossing`, a picture that crosses the screen |

A place is `{ x, bottom, width }` in percent of the play area between the top and bottom bars. `bottom` is measured from the ground, so feet stay on it on every screen.

**A value the app does not know:** an app that was not updated treats the whole scene as missing and shows the lesson on its plain screen. The lesson itself is not affected.

`scenes`, `art-corner` and `catalog` cannot be lesson or scene ids, because they are names in the `packs/` folder.
