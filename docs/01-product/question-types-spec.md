---
category: product
title: "More question formats"
status: decided
updated: 2026-12-24
related:
  - 03-content/lesson-pack-format.md
  - 01-product/more-languages-spec.md
  - 01-product/custom-learning-paths-spec.md
  - 04-architecture/design-patterns.md
  - 05-policies/child-safety-and-privacy.md
---

# More question formats

**Wish of the user (2026-12-24):** fill in the blank, single choice, multiple choice, short answer, matching, drag and drop; and new formats later without large changes to the database or existing features. **Decided** with the [three answers](#choices-made); built as [M21](../08-delivery/m21-plan.md), approved on 2026-12-24.

**Try it:** open the [prototype](../02-brand/question-types-prototype/index.html) in a browser.

## The formats
| Wish | Today | Proposal |
|---|---|---|
| Single choice | `tap-choice`, `listen-and-pick`, `count-objects` | Stays |
| Matching | `drag-match` | Stays |
| Drag into the right position | `sequence` (order) | Stays; blanks can also be filled by dragging |
| Drag into categories | – | **New: `sort-groups`** |
| Multiple choice | – | **New: `multi-choice`** |
| Fill in the blank | – | **New: `fill-blank`**, with words, letters or numbers |
| Short answer | – | **New: `short-answer`** |

So there are four new types, and the 398 questions of today do not change.

## How each one works
**All:** touch, mouse and keyboard; dragging always has a tap alternative; question and answers in one language ([rule](../03-content/bilingual-model.md#questions-and-answers)); a wrong try costs nothing but the "first try" star, as today.

| Type | Limits | Right when | After a wrong try |
|---|---|---|---|
| `multi-choice` | 3 to 6 choices, 2 or more right, at least 1 wrong | All right ones and no wrong one | Right ones stay chosen; "One more to find!" or the wrong ones are marked. A square on each tile shows that several can be chosen |
| `sort-groups` | 2 or 3 groups, 3 to 8 items, no empty group | Each item in its group | Wrong ones are marked, the rest stays |
| `fill-blank` | 1 to 3 blanks. `words` or `letters`: 2 to 6 tiles, may include extra ones. `number`: 0 to 999 | Each blank has its answer. Equal tiles may swap places | Wrong blanks are marked |
| `short-answer` | 1 to 8 accepted answers, up to 40 letters | The text equals one of them after cleaning | "Almost! Look at the marks" when only Vietnamese marks are missing |

**Cleaning a typed answer:** capital letters, extra spaces and a full stop at the end do not matter. Both ways of writing a mark (`hòa`, `hoà`) are the same. A **wrong or missing** mark is a wrong answer with help, because in Vietnamese it is another word. No guessing of spelling mistakes: the author lists what is accepted.

## Typing at age 6 to 8
Your wish says "type into input fields". Many children of 6 cannot type yet, the keyboard covers half of a phone, and Vietnamese marks need Telex. So:

| Way | Good for | Suggested from |
|---|---|---|
| Tiles with words or letters | Reading, spelling, Vietnamese marks | Age 6, the normal choice |
| Own number pad | Math | Age 6 |
| Keyboard | Short answers of one or two words | Age 7 to 8, one per lesson at first |

The keyboard's suggestions and corrections are switched off as far as the browser allows; some keyboards ignore that.

## Own words
"What do you like to do on a sunny day?" has no right answer, and the app cannot judge one offline. So there is a second kind of `short-answer` without right or wrong. The child writes, taps Done, and sees one possible answer. It does not count for stars.

**The text is never saved or sent.** Children may write names, addresses or worries there. Collecting that would be new personal data about a child, which our [privacy rules](../05-policies/child-safety-and-privacy.md) do not allow today, and someone would have to read it and react. For all formats we keep only what we keep now: right or wrong, and which try. If teachers should read answers later, that is its own plan, with the lawyer.

## Easy to extend
### The database does not change
| Data | Where | New format |
|---|---|---|
| Questions of a lesson | One JSON document, `lesson_version.content_json` | Another shape in the same document |
| One answer | `progress_event`: activity id, right or wrong, which try | The same for each format |
| Stars, totals, later the learning record | Count answers, not formats | The same |

**Rule:** a new question format never needs a new table or column. If one seems to, the format is wrong, or it is a new feature.

### What is in the way today
Each type is listed by hand in about 12 places. The compiler finds the ones in TypeScript, but nothing finds those in the API.

| Part | Places |
|---|---|
| Lesson schema | list, extra checks, sample |
| Kids app | registry, Nunu's pose |
| Studio | list, empty question, form, missing texts |
| Content tools, tests | `art-needs`, `apply-art`, `solve.ts` |
| API | drafting, usage totals, speech |

And one real fault: **an app that was not updated refuses the whole lesson** when it contains one unknown type, because the check of the file fails before the player could leave that question out.

### Target: one definition per format
```mermaid
flowchart LR
  def["One definition<br/>packages/lesson-schema/src/activities/fill-blank"]
  def --> kids["Kids app: one view,<br/>loaded when needed"]
  def --> studio["Studio: one form"]
  def --> tools["Content tools, checks"]
  def --> list["Generated list"] --> api["API: drafting, totals,<br/>speech, content check"]
```

The definition holds what everyone needs: fields and limits, extra checks, an empty question, its texts, pictures and spoken parts, how an answer is checked, and a sample. **A new format is then:** one definition, one view, one form, texts in two languages. The player, sync, stars, parent area, API and database stay untouched. A test adds a made-up format to prove it.

- **Loaded when needed:** the views of the four new formats are not part of the first download (budget 150 KB) nor of lessons that do not use them; they are saved for offline play like the rest of the app.
- **Older apps:** an app that does not know a format says "This lesson needs the newest app" when the lesson is opened, and plays all others. Leaving out single questions would be worse: the lesson would miss its goal without anyone noticing.
- **Not a plug-in system:** formats are our own reviewed code, never loaded from outside ([why](custom-learning-paths-spec.md#components-from-contributors)).

## In the Studio
The author picks a format from pictures with plain names ("Fill in the blank", not `fill-blank`) and sees the result next to the form, as today. For a blank, the author marks a word in the sentence and it becomes the blank. Checks say in words what is missing.

The plan with its order, texts and effects is in [M21](../08-delivery/m21-plan.md).

## Risks
| Risk | Answer |
|---|---|
| Too many formats confuse young children | At most [four formats in one lesson](../03-content/lesson-pack-format.md#mix-of-formats-in-a-lesson); new ones first in later levels |
| A right answer is not in the author's list and counts as wrong | Preview, several accepted answers, tiles as the normal choice; watch it in the pilot |
| The keyboard hides the question | Question and field at the top; tested on real phones, which a browser test cannot replace |

## Choices made
By the user on 2026-12-24.

| Question | Answer |
|---|---|
| How do children answer? | Tiles and number pad; the keyboard only for short answers |
| Questions in the child's own words? | Yes, without right or wrong, never saved |
| When? | After M20, before the Art corner (M14) |
