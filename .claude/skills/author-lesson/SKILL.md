---
name: author-lesson
description: Write or edit a DreamyLearn lesson pack (EN and VI text, activities, curriculum tags, catalog entry) and validate it. Use whenever lesson content under content/seed/ or content/catalog.json is added or changed.
---

# Author a lesson

**Files or tools?** Lessons that every new database starts with are files, made with the steps below: this is the main way for work in this repository. A lesson for a running DreamyLearn is made in the Studio or with its AI tools ([guide](../../../docs/03-content/designing-with-ai.md)); do not copy it back into files unless the user asks.

Docs: `docs/03-content/` (lesson format, curriculum, writing rules). Lesson content is data validated by `packages/lesson-schema`.

1. Copy the closest folder in `content/seed/<lesson-id>/lesson.json`; `lessonId` equals the folder name. Short lessons: ≤ 5 minutes, 3–6 activities.
2. Every user-visible string is `{ "en": …, "vi": … }`; every activity has `feedback.correct` and `feedback.retry`, kind and never shaming. Mark unsure Vietnamese `TODO(review-vi)` in the card report and ask for a native review before release.
3. Picture items use `symbol` (or `image`) with `hideLabel: true` only when the name is still a text label for screen readers. Audio is optional: a missing file must never break a lesson (preferred voice → other voice → text).
   Exact pictures (shapes, clock, ruler, blocks, plate, positions) are drawn: name the image `fig-<kind>-<detail>.webp` (kinds in `content/src/figures.ts`) and run `pnpm --filter @dreamylearn/content draw-figures`.
   A lesson in a level with `contentLanguage` carries the same `contentLanguage` (Tiếng Việt: `"vi"`).
   A question and its answers are in the same language (`docs/03-content/bilingual-model.md`): never ask for a translation. In a language lesson write the taught language first; the other language is still required but children do not see it.
4. Add the lesson to `content/catalog.json` (island, level, order, version).
5. Validate: `pnpm --filter @dreamylearn/content validate`, then `pnpm --filter @dreamylearn/content build-packs` (writes the git-ignored `apps/kids/public/packs/`). The validator also enforces the pack size budget and rejects orphan seed folders. `pnpm --filter @dreamylearn/content test` checks the content rules (prompt length, kind words, hints, correct sums, unique names).

**Which format for which goal** (at most four in a lesson, [rule](../../../docs/03-content/lesson-pack-format.md#mix-of-formats-in-a-lesson)):

| Goal | Format |
|---|---|
| Recognise one thing; the first question about something new | `tap-choice`, `listen-and-pick` |
| Know a whole kind ("all the fruits") | `multi-choice` |
| Tell two or three kinds apart | `sort-groups` |
| Connect word and picture, sum and result | `drag-match` |
| Build a sentence, order numbers or a story | `sequence` |
| A word in its sentence, a missing letter, a result without choices | `fill-blank` (`words`, `letters`, `number`) |
| Count | `count-objects` |
| Remember and write a word | `short-answer` with `accepted`: list every right answer ("monkey", "a monkey") |
| Talk about oneself | `short-answer` with `sample`: no star, never saved |

Tiles and the number pad come before the keyboard: use `short-answer` only for a word the lesson has already practised, once per lesson, as the last or second last question. Its picture must be a file (`image`); an emoji is not possible.

**AI tools of other people** read `api/src/DreamyLearn.Api/Features/Mcp/Guides/{lessons,vietnamese,curriculum}.md`. When a rule here changes, change it there in the same commit ([how](../../../docs/03-content/content-workflow.md#guides-for-ai-tools)).

**Long words:** prefer answers of at most six letters when three or more stand in a row. Play a new lesson with `pnpm --filter kids e2e all-lessons --project=desktop --grep <lesson-id>`: it fails when a word breaks in the middle on a small phone.
