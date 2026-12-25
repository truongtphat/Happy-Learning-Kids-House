---
category: architecture
title: "The journey of a lesson: from creating to finishing"
status: living
updated: 2026-12-25
related:
  - 04-architecture/system-flows.md
  - 03-content/content-workflow.md
  - 01-product/child-access-spec.md
  - 07-engineering/technical-documentation.md
---


# The journey of a lesson: from creating to finishing

The whole way on one page: an author makes a lesson, a child learns with it and finishes it, an adult sees the result. Technical details of single steps are in [system flows](system-flows.md).

**Solid = works today. Dashed = planned or missing.**

## The whole journey
```mermaid
flowchart TB
  subgraph studio["Studio: author and reviewer"]
    s1["1. Create<br/>the lesson"] --> s2["2. Write and<br/>try it out"]
    s2 --> s3["3. Review"]
    s3 -->|"changes needed"| s2
  end
  subgraph server["Server"]
    s4["4. Publish:<br/>build the pack"]
  end
  subgraph kids["Kids app: child"]
    s5["5. Lesson appears<br/>on the island"] --> s6["6. Open the lesson"]
    s6 --> s7["7. Learn, question<br/>by question"]
    s7 --> s8["8. Finish:<br/>stars and stickers"]
    s8 -->|"next lesson"| s6
  end
  subgraph after["Afterwards"]
    s9["9. Save<br/>and sync"] --> s10["10. Adult sees<br/>the progress"]
  end
  s3 -->|"approved"| s4
  s4 -. "missing until hosting, M3-11" .-> s5
  s8 --> s9
```

**One gap today:** a pack published in the Studio does not reach children until hosting joins both sides ([M3-11](infrastructure.md#built-and-planned)). Until then children get the lessons [built from the repository](system-flows.md#content-from-the-repository).

## Creating: steps 1 to 4
```mermaid
flowchart TB
  new["Say what it teaches,<br/>choose the level"] --> draft["Draft"]
  old["New version of<br/>a published lesson"] --> draft
  draft --> edit["Write questions, pictures, hints"]
  edit --> preview["Play it in the preview"]
  preview --> ready{"All checks fine<br/>and saved?"}
  ready -->|"no, the list shows what is missing"| edit
  ready -->|"yes"| review["In review"]
  review --> ok{"Reviewer or admin:<br/>good for children?"}
  ok -->|"no, with a note"| edit
  ok -->|"yes"| build{"Media complete,<br/>within 800 KB?"}
  build -->|"no"| review
  build -->|"yes"| pack["Published:<br/>pack and catalog"]
```

**Taking a lesson back:** an admin archives the published version; the version before it is offered again, or the lesson leaves the catalog if there is none.

## Learning: steps 5 to 9
```mermaid
flowchart TB
  tap["Child taps a lesson"] --> access{"Opened by an adult,<br/>time left today?"}
  access -->|"no"| wait["Kind screen:<br/>ask your grown-up, or time for a break"]
  access -->|"yes"| load["Lesson from the device,<br/>else from the internet"]
  load --> ask["Question"]
  ask --> check{"Right?"}
  check -->|"no: try again,<br/>hint from the second time"| ask
  check -->|"yes: praise"| more{"More questions?"}
  more -->|"yes, and time left"| ask
  more -->|"time is up"| wait
  more -->|"no"| stars["1 to 3 stars,<br/>maybe a sticker"]
  stars --> save["Saved on the device"]
  save --> sync["Sent when online"]
  stars --> next["Next lesson or map"]
```

- **Nobody fails:** a finished lesson always earns a star. Right at the first try in at least 80 % of the questions gives three, 50 % gives two.
- **Leaving in the middle:** the app asks once. The next time the lesson starts from the beginning; finished lessons are never lost.
- **Time runs out in the last question:** the lesson can still be finished.
- **Demo lessons** without an account save nothing.

## Step by step
| Step | What happens | If it goes wrong | Code |
|---|---|---|---|
| 1. Create | Title in both languages, what it teaches, a level that fits. The server makes the name for addresses and writes place and language into the draft. Or a new version of an existing lesson | Two people take the same name: the second gets the next number. Place or language changed in the JSON view: `lesson_place_mismatch`, nothing is saved | `NewLessonScreen.tsx`, `level-choice.ts`, `LessonDraftService.cs`, `LessonPlacement.cs`, `LessonSlugMaker.cs` |
| 2. Write and try | A format chosen from pictures, questions as data, checks and advice while typing, the real kids app as preview | Unsaved changes: the Studio warns. The server saves unfinished drafts, but no double or unknown fields and no hidden characters: `invalid_content` with the places | `LessonEditor.tsx`, `lesson-checks.ts`, `LivePreview.tsx` |
| 3. Review | The server checks the whole lesson. Then someone else reads it; unclear places are listed. An admin may approve their own, and only an admin approves work of an AI tool | Something is wrong: `lesson_not_ready` with the places. Back to the author with a note | `LessonReadiness.cs`, `LessonContentRules.cs`, `ReviewDialogs.tsx`, `LessonTransitions.cs` |
| 4. Publish | Exactly the content that was on the screen (compared by its hash): pack with a fixed version number, new catalog | Changed meanwhile: `changed_since`, and the newest is shown. A failed build: everything is undone, the lesson stays in review | `LessonPublicationService.cs`, `PackBuilder.cs`, `CatalogPublisher.cs` |
| 5. Appear | The app loads the catalog and fetches the next two lessons ahead | Offline: the last known catalog. A level in a language the app does not know is left out | `load-pack.ts`, `prefetch-next.ts`, `IslandScreen.tsx` |
| 6. Open | Checks the adult's pass and the daily limit, loads the lesson | Not on the device and offline: back to the map. A question format this app does not know: "This lesson needs the newest app", with an update; nothing is recorded, and "next" goes past the lesson until the app starts anew | `LessonPlayerScreen.tsx`, `use-access-guard.ts`, `load-lesson.ts`, `unknown-formats.ts`, `NewerAppNeeded.tsx` |
| 7. Learn | One question at a time, answers checked on the device | No sound: text. No scene: plain screen. Own words (`short-answer` with a sample): the text stays on the screen, with no event, count or star | `LessonRun.tsx`, `session.ts`, `registry.ts` |
| 8. Finish | Stars, stickers, offer of the next lesson | – | `scoring.ts`, `complete-lesson.ts`, `CompletionView.tsx` |
| 9. Save and sync | First on the device, then to the server, never counted twice | Tried again later by itself | `progress-store.ts`, `run-sync.ts`, `SyncEndpoints.cs` |
| 10. See | Lessons, stars, skills and time of the child; for each lesson the time and how many answers were right the first time | Not synced yet: shown later. A lesson from before the time was recorded: "–" | `SummaryBuilder.cs`, `LessonRecordQuery.cs`, `DashboardScreen.tsx`, `LessonRecord.tsx` |

**On purpose, nothing flows back to the author:** there are no totals over all children ([decision log](../06-decisions/decision-log.md)). Authors learn what works from the pilot and from adults.

## What will change this journey
| Milestone | Step |
|---|---|
| [M16](../08-delivery/m16-plan.md) | 1 to 3: AI tools make drafts; the server checks the content |
| M3-11 | 4 to 5: published lessons reach children |

## Keeping it true
- A change to a step changes this page in the same commit ([rule](../07-engineering/technical-documentation.md)).
- `check_tech_docs.py` fails when a file named here no longer exists.
- One automatic test walks steps 1 to 10 in this order, from [M20-TA](../08-delivery/tasks/m20/m20-ta-tests.md) on. If the journey changes, the test changes with it.
- Each milestone review reads this page against the running app and removes finished rows from the table above.
