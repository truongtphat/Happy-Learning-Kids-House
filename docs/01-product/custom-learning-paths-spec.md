---
category: product
title: "Custom learning paths and lesson maker (proposal)"
status: draft
updated: 2026-12-23
related:
  - 01-product/vision-and-decisions.md
  - 01-product/child-access-spec.md
  - 03-content/content-workflow.md
  - 03-content/lesson-pack-format.md
  - 05-policies/child-safety-and-privacy.md
  - 05-policies/security.md
---

# Custom learning paths and lesson maker (proposal)

**Phase A is approved as [M12](../08-delivery/m12-plan.md) and built on 2026-12-23. Phases B to F are not decided.** This proposes how parents, and later teachers, could build their own learning paths and lessons, with AI help and shared content. Nothing else here is built or planned into cards until the [choices](#choices-to-make) are made and logged.

## The idea in short
An adult builds a **path** for a child: an ordered list of lessons. At first the lessons are ours; later the adult can make their own, by hand or with AI, and later still share them. The child sees one more path on the map, and plays it as any other lesson, also offline.

Four principles keep it safe and simple:
1. **Everything an adult makes is data, never code.** It passes the same lesson schema and is played by our own activity templates.
2. **The wider the audience, the stronger the check.** Own child: the adult approves. Anyone else's child: DreamyLearn reviews.
3. **AI talks to adults only.** Children never chat with AI, and no child data goes to it.
4. **An adult is always in charge.** Paths and lessons are given by a responsible adult, who can see the child's time and progress ([rule](../05-policies/child-safety-and-privacy.md#adult-supervision-and-online-time)).

## Words we use
| Word | Meaning |
|---|---|
| Path | An ordered list of lessons an adult puts together for one or more children |
| Family lesson | A lesson made by an adult, visible only to their own children |
| Shared lesson | A family lesson that DreamyLearn reviewed and offers to others |
| Activity template | The code that plays one kind of activity (`tap-choice`, `sequence`, …) |
| Lesson recipe | A ready-made lesson outline with gaps to fill in. Data only |

## Phases
Each phase is useful alone, and we can stop after any of them.

| Phase | The adult can | New risk | Waits for |
|---|---|---|---|
| **A. My paths** | Pick from the published lessons, order them, name the path, give it to a child | Low: only the path name is free text | Nothing |
| **B. Lesson maker** | Make family lessons from recipes and the five templates, with our picture library | Medium: free text reaches their own child | A; server-side checks; a voice solution |
| **C. AI help** | Describe a lesson and get a draft to edit and approve; get a suggested path | Medium: wrong or unsuitable output, cost, keys | B; an AI provider; lawyer |
| **D. Teachers** | Give paths and lessons to a class | High: children of other families | Child access "after the pilot"; lawyer |
| **E. Sharing** | Offer lessons, recipes and paths to everyone; reuse those of others | High: public content by users, reports, copyright | C or B; reviewers; lawyer |
| **F. Payments** | Buy AI drafts beyond the free amount | Money, refunds, tax | Proof that families use C |

New activity templates from contributors can start at any time, because they arrive as reviewed code ([below](#components-from-contributors)).

## Phase A: my paths
- Made in the parent area, behind the parent gate, in its own lazy-loaded part so the child's first screen stays within budget.
- The adult searches lessons by title and subject, adds up to 30 and orders them. The screen gently suggests variety and never blocks. Minutes and curriculum tags are not in the catalog, so they are not shown.
- A path stores **lesson ids, not copies**, so corrections reach it. A lesson that is archived is skipped.
- The path reaches the child's devices with sync and is kept on the device, so it works offline. Its lessons are downloaded ahead like any others.
- Progress is shared: a lesson finished on the island is also finished in the path.
- Each child has one path at a time. On the map it is one extra place, "My path", at the little boat. It does not replace the islands. The access pass and daily limit apply unchanged.
- Paths are part of the account download and are deleted with the account.

## Phase B: lesson maker
- Starts from a recipe or a copy of a published lesson, never from an empty page. The Studio's activity forms and checks move to a shared package and are reused; adults still never enter the Studio.
- **Pictures come from our library only.** No uploads: they would bring photos of children, copyright and image moderation.
- One language is enough for a family lesson. Today the schema requires English, so this needs a schema change.
- Before a child can open it, the adult must **play it through in the preview** and confirm. Every edit needs this again.
- **Voice is a real gap.** Many children of 6 cannot read yet, and speech is generated only when we publish. Without it a family lesson is silent text. Options: generate speech when the adult approves (cost per lesson), or the device's own voice (free, uneven Vietnamese). To be tested before B is planned.

## Phase C: AI help
```
Adult's request ─► limits + fixed instructions ─► AI ─► schema check ─► content check ─► adult edits, plays, approves
```
- The Studio already has the start of this: a draft endpoint, a prompt builder and a parser. No provider is connected yet.
- The request form has set fields (topic, age, goal, activity types) plus a short note. It asks the adult not to enter names or personal details. Nothing from the child's profile or progress is added.
- AI output is untrusted. It may only fill our schema; it cannot choose links, files or code.
- The content check covers violence, sexual content, self-harm, hate, dangerous "try this at home" acts, brands and personal data. Uncertain means refused, with a kind explanation.
- AI makes factual mistakes. The checks compare what can be computed (a count, one correct answer); the adult is told to check the rest.

### Whose AI key?
| Option | Good | Bad |
|---|---|---|
| **Our key, small free monthly amount** (recommended first) | Works for every parent; one provider to check and one set of safety settings | We pay; needs hard limits per account and in total |
| Parent's key, not stored: sent with each request, forgotten afterwards | No cost for us; nothing to steal from our database | Pasted each session; few parents have one, and a chat subscription is not an API key |
| Parent's key, stored encrypted | Convenient | A leak costs our users money; the riskiest data we would hold after children's data |

Recommended: our key first; then the unstored parent key if people ask for it. In both cases requests go through our API, so the same checks always apply.

## Components from contributors
| What | How it arrives | Why |
|---|---|---|
| Recipes, lessons, paths | Data, through the lesson maker and our review | Cannot run anything |
| **Activity templates** | **Code, as a pull request to our repository**, with tests, accessibility and performance checks, and our review | A plug-in loaded at run time could read a child's data or show anything. It also breaks our security headers, the size budget and offline play |

So "plug-in architecture" here means a clean internal contract, not a marketplace of third-party code.

Candidates for new templates that serve the goals (each still needs a decision-log entry): **sort into groups** (critical thinking), **choose what happens next** (stories, problem-solving), **make your own** (creativity, no wrong answer) and **try it for real** (life skills away from the screen, such as setting the table, confirmed by an adult).

## What has to change in the system
The base is good: lessons are data, players are registered per type, and answers are checked on the device. These gaps were found in the code:

| Today | Problem | Change | Phase |
|---|---|---|---|
| The API accepts any JSON object as lesson content (`LessonRequestValidator`); the schema is checked only in the Studio | Fine for trusted staff, not for the public: anyone can call the API directly | Check the full schema on the server, from the JSON Schema that `lesson-schema` already generates. That file leaves out the cross-field rules (such as exactly one correct choice), so those need a server version with shared test cases | B |
| Sync finds a lesson by its slug, which is unique only inside a level; with duplicates it takes the lowest id | Two families' lessons with the same slug would mix up progress | Family lessons get a random, globally unique id | B |
| Packs and the catalog are public files | Family lessons must not be public, even with unguessable addresses | Serve them from the API to the family's own signed-in or linked devices, then keep them on the device | B |
| A linked device may only read its child and sync | It cannot fetch a path or family lesson | Allow reading what is assigned to its own child, nothing else | A, B |
| Activity types are listed again in the API (drafting, metrics, speech) and in the Studio | A new template means edits in many places | One definition per template: schema, defaults, form, player, speech slots. The API reads the list from the generated schema | B |
| All five templates load with the lesson player | Grows with each new template | Load each template when a lesson needs it | With the sixth template |
| The AI draft check looks for links and `<` only | Does not judge meaning | Add the content check | C |

New tables (sketch): `learning_path` (owner, title), `learning_path_item` (path, position, lesson), `learning_path_child` (path, child); later `family_lesson` with versions and approval, `ai_usage`, `content_report`. Family lessons stay apart from the published `lesson` tables, so a missing filter can never put one in the public catalog.

## Supervision and online time
| | Today | Proposed |
|---|---|---|
| Who opens the app | The parent, with an access pass and an optional daily limit | Same for every path and family lesson |
| Time | Minutes per day for the last 7 days, in the parent area | Phase A: also the last 4 weeks, which the server already keeps |
| Two devices | The longest device counts, so time on two devices is **shown too low** | Phase A: count per device and add up. The daily limit then uses the total known at the last sync |
| Days played offline | Time not sent before the date changes is **lost** | Phase A: kept on the device and sent later |
| Progress | Lessons, stars, skills, latest lessons | Phase A: progress in each path |
| Teachers | – | Phase D: only time and progress in their own class, after the parent approves. Time at home stays with the parent |

Counting per device adds one random device number to the daily totals. It must be added to the data model, the privacy notice and the account download.

## Safety
| Threat | Protection |
|---|---|
| Unsuitable content for a child | Schema limits, content check, adult approval; DreamyLearn review before anyone else sees it |
| An adult targets other people's children | No sharing before E; no messages or comments, ever; no free text from one user to another's child without review; authors shown as "a teacher" or a checked name |
| Instructions hidden in a prompt or a shared lesson | AI has no tools and no data access; its output is only a lesson that is checked again |
| Scripts or links in content | Text only, links refused, existing security headers |
| Stolen AI budget | Verified email (we have no email provider yet, so C needs one), limits per account and per day, a total monthly stop |
| Reading another family's lesson | Ownership check on every request, with tests |
| Child opens the maker | Parent gate; approving a lesson or using AI needs the password, because a child who can multiply passes the gate |
| Bad lesson found after sharing | Report button for adults, switch-off at next sync, list of who made and approved it |

**Cheating:** stars are worked out on the device, which offline play needs, so a skilled person can fake them. Today there is nothing to win by it: no leaderboard, prize or certificate. We keep it that way, and tell teachers in D that stars show practice, not test results.

## Learning quality
- The path editor groups lessons by subject and level and suggests a mix, so the adult sees more than a list.
- Recipes are written from good existing lessons: one goal, 3–5 activities, easy to hard, kind feedback.
- No points for time spent, no streaks, no endless "next". Short lessons, breaks and the daily limit stay.

## Decisions this would change
| Current decision | Change | From |
|---|---|---|
| MVP is Language + Math with our own content | Add "my paths" | A |
| A DreamyLearn reviewer checks every lesson before publishing | Stays for everything public. For a family lesson, the adult's own approval counts | B |
| Free: no payments | Paid AI amounts | F |
| Teachers come after the pilot | None | D |

## Questions for the lawyer
Not checked by us; add them to the existing brief before phases C to E.
1. Do shared lessons make DreamyLearn a social network or content platform that needs a licence or notice in Vietnam?
2. What do Vietnam's AI rules ask of an AI feature in children's education, for example labels?
3. If an adult's request to AI goes abroad, is that a transfer of personal data that needs a filing?
4. Who is responsible for a harmful or copied lesson, and what must the terms for authors say?

## Choices to make
| # | Question | Recommendation |
|---|---|---|
| 1 | When do we start? | **Decided 2026-12-23: A as [M12](../08-delivery/m12-plan.md)**, started when the user says so. No build card is open and the pilot waits for the lawyer and accounts. A is small, and the pilot can then show whether parents want it. Plan B onwards after the pilot |
| 2 | May an adult approve a lesson for their own child, without our review? | **Yes**, after playing it through |
| 3 | Whose AI key first? | **Ours, with a small free amount** |
| 4 | May contributors add code? | **Only by pull request**, never loaded at run time |
| 5 | May adults upload pictures? | **Not at first**: library only |
| 6 | May a teacher see time spent at home? | **Decided 2026-12-23: no**, only time in their class |
