---
category: architecture
title: "Design patterns and techniques"
status: living
updated: 2026-12-25
related:
  - 04-architecture/overview.md
  - 04-architecture/system-flows.md
  - 04-architecture/database-design.md
  - 07-engineering/coding-standards.md
---

# Design patterns and techniques

What we use, where, which problem it solves, and what it costs. Database techniques are in [database design](database-design.md#techniques-in-use). A new pattern gets a row in the same change.

## Whole system
| Pattern | Where | Problem it solves | Price |
|---|---|---|---|
| **Offline first, local first** | Kids app | Bad or no internet at home and at school | Two copies of progress that must be merged |
| **Outbox queue** | `progressEvents` in IndexedDB, `features/sync` | A result must survive a closed app and a lost connection | Results reach the parent page a little later |
| **Idempotent writes** | Event ids made on the device | Sending again after a lost answer would count twice | The server looks up each id |
| **Merge that never loses** | `ProgressMerge.cs`, `merge-server-progress.ts` | Two devices, any order of arrival | A result cannot be taken back |
| **One class per kind** | `Features/Proposals/IProposalKind.cs`, listed in `ProposalSetup.cs` | A growing `switch` in every step of deciding | Kinds must fit one contract |
| **Name what you saw** | `contentHash` when publishing and accepting | Someone changes the content after the admin looked at it | One more question when it did change |
| **Unchangeable versions** | Lesson packs `v1`, `v2` | Old files in a cache; a lesson changing while a child plays | A small correction needs a new version |
| **Content is data** | `packages/lesson-schema` | A new lesson needs no app release | The schema must stay compatible |
| **One schema for everyone** | Zod in the apps, Studio and content tools | Four places that understand a lesson differently | The .NET API does not have it and checks little until [M16-02](../08-delivery/tasks/m16/m16-02-lessons-api.md) |
| **Contract first client** | OpenAPI → `packages/api-client` | App and API drift apart | Must be generated after each API change |

## API
| Pattern | Where | Problem it solves | Price |
|---|---|---|---|
| **Vertical slices** | `Features/<Name>/` | One change touches one folder, not five layers | Shared logic must be noticed and moved |
| **Pure rules, thin endpoints** | `ProgressMerge`, `LessonTransitions`, `AccessPassRules`, `RewardRules` | Rules can be tested without a database | More small files |
| **Closed by default** | Fallback policy "signed-in parent" in `StaffPolicies.cs` | A forgotten rule would open an endpoint | Public ones must say so |
| **Owner in every query** | `ParentId` in each family query; others get 404 | One family reading another | Must be tested for each endpoint |
| **Replaceable services** | `ITextToSpeech`, `ILessonDrafter`, `IMediaStorage`, `IAudioEncoder` | The provider is not chosen yet; tests need none | The "not configured" version answers 503 |
| **Rotating refresh tokens** | `RefreshRotation.cs` | A copied token would work for 30 days | Two tabs at once need a 10-second grace |
| **Account checked on each request** | `AccountExistsValidator.cs` | A deleted account or removed role would work until the token ends | One short query per request |
| **Growing wait after wrong passwords** | `SignInLimiter.cs` | Guessing, without locking the owner out | In memory: correct for **one** API process only |
| **Rate limits** | `RateLimiting.cs` | Overload and guessing | Same: counted per process |
| **One error format** | Problem Details with short codes in `errors` | Apps translate codes, users never see server text | Codes are part of the contract |
| **Modular monolith** | One API, one database | Several services would need several servers and people | Everything is released together |

## Apps
| Pattern | Where | Problem it solves | Price |
|---|---|---|---|
| **Features with a front door** | `features/<name>/index.ts` | Everything depends on everything | Agreed, not enforced by a tool |
| **One definition per question format** | `lesson-schema/src/activities/<type>/`: fields and rules (`schema.ts`, `index.ts`), answers (`answer.ts`), what authors need (`authoring.ts`). The kids app adds pose and view in `features/activities`, the Studio its form | The same list of types stood in eight places; a new format meant searching for them | A format must fit the contract. Lists by type are `Record<ActivityType, …>`, so the compiler names what is missing |
| **Two entries of one package** | `@dreamylearn/lesson-schema` and `…/authoring`; eslint keeps the second out of the kids app | Children would download what only authors need | Two places to look |
| **Views come with the lesson** | `activities/views.ts`, called in `load-lesson.ts` | A child would wait in the middle of a lesson for the next question's view | If a file is gone after an update, the lesson does not open and offers a new start |
| **One list, everything loops over it** | `packages/language`; the API's copy in `Features/Languages`. Question formats: the API reads `activity-types.json`, which the build of `lesson-schema` writes | Adding a language meant searching about 25 places | The API has copies, because its Docker build sees only `api/`; tests keep them equal |
| **Read tolerantly, write strictly** | `known-languages.ts` in the kids app; building, Studio and API stay strict | One unknown entry closed every island in an older app | Something can be missing without a message to the child |
| **Load on demand** | `lazy` routes, sync loaded after start | 150 KB budget | A short wait at first use |
| **Service worker** | `vite-plugin-pwa` | Start without internet | An update shows at the next start |
| **Small stores without a library** | `useSyncExternalStore` in `session.ts` | State shared by a few screens | Written by hand |
| **Token only in memory** | `session-token.ts` | A script could read it from storage | One refresh at each start |
| **Decoration never fails loudly** | `load-scene.ts`, audio fallback | A missing picture or sound would stop a child | Such errors must be found by tests |
| **Embedded real app as preview** | `/preview`, `LivePreview.tsx`, messages between windows with checked origins | The Studio would show something other than the child sees | Only the Studio's address may embed it |
