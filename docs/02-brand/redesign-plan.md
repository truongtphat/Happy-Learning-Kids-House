---
category: brand
title: "Redesign plan: kids app and Studio"
status: in-progress
updated: 2026-12-23
related:
  - 02-brand/ux-ui-guidelines.md
  - 02-brand/color-and-eye-comfort.md
  - 02-brand/mascot-nunu.md
  - 08-delivery/execution-model.md
---

# Redesign plan: kids app and Studio

**Status: approved by the user on 2026-12-22** (the look, and choices 1–4 in §4). Choice 5 was approved on 2026-12-23. M8 (PR #34) and M9 (PR #35) are done; M10 is next.

**Prototype:** open [redesign-prototype/index.html](redesign-prototype/index.html) in a browser (no server; run `pnpm install` once for the fonts). It switches between the kids app, the Studio, screen sizes and pictures of today's screens. All 26 lessons can be played in EN and VI.

## 1. What is wrong today
Seen in the running app on 2026-12-22 (iPad 1180×820, phone 390×844, Studio 1366×768).

| Where | Problem | Effect |
|---|---|---|
| Kids, every screen | Nunu is an empty grey box, although the character sheet is approved | The app has no character or warmth |
| Welcome | Text and three stacked buttons on a blank page | Nothing says "adventure" |
| World map | The map is only a picture; the islands are opened from a list below it | Children tap the island and nothing happens |
| Island | Lessons are a list of form-like rows | No sense of a journey |
| Lesson, phone | The third answer is cut off below the screen | A child can miss an answer |
| Lesson, iPad | Small content, half the screen empty | Harder to see from a healthy distance |
| Lesson end | The only way on is back to the island | One extra step before every next lesson |
| Stickers | Four identical grey stars | Nothing to look forward to |
| Studio home | Says "No lessons yet" although lessons exist | The first screen is wrong and useless |
| Studio lessons | No search or filter; the level column shows an internal id | Hard to find work |
| Studio editor | One lesson is a 12,208 px page (about 16 screens); the preview opens separately | Slow editing, easy to miss a mistake |
| Studio, all | Headings fall back to a system font; full-width buttons; no icons | Looks unfinished |

## 2. Design idea
- **Kids: the art is the interface.** The approved map, islands and Nunu fill the screens where a child chooses. Lesson screens stay plain and neutral, so the question is the only thing to look at.
- **Studio: a quiet work desk.** Same colors, denser layout. It opens on what needs doing, and shows the lesson as a child sees it while it is edited.

The color tokens, fonts and stack do not change.

## 3. What changes
| Screen | New design |
|---|---|
| Welcome | Full map, large waving Nunu, one Start button |
| World map | Tap the islands themselves; Nunu stands on the current one; phones swipe across the map; a bar at the bottom always offers the next lesson |
| Island | A winding path of numbered stones with stars; nothing is locked |
| Lesson | Nunu asks the question in a speech bubble and reacts; children tap objects to count them; answers fit without scrolling on the tested phones, except 3 px in one lesson; feedback always appears in the bottom bar |
| Lesson end | Stars, a new sticker if earned, then "Next lesson" |
| Stickers | Nunu poses as stickers; the ones to come are shadows with "2 more to go" |
| Parent progress | Numbers, week chart, skills and access date on one page |
| Studio home | Waiting for review, drafts to finish, live lessons by island |
| Studio lessons | Search in EN or VI, status filter with counts, grouped by island and level |
| Studio editor | Activity list, one activity at a time with EN and VI side by side, live playable preview, checks that link to the problem |
| Studio media and voices | Picture grid with drop area; listen to a voice from the list |

## 4. Rule changes
All five are approved ([decision log](../06-decisions/decision-log.md)); 5 is built in M10.

| # | Proposal | Today's rule | Why |
|---|---|---|---|
| 1 | Art may fill the screen on welcome, map, island and lesson end; never in a lesson; text always sits on a plain panel | 60–90% neutral on every screen | Choosing is the moment for atmosphere; learning is not |
| 2 | One way back per screen: Back, or Map on an island | Home and Back on every screen | From an island both lead to the same place |
| 3 | No bottom navigation on phones | Bottom navigation with up to 4 items | A child has only two places to go: map and stickers |
| 4 | Use Nunu poses as the four stickers | Separate sticker art (M6-14) | Removes a task that waits for the user |
| 5 | Let the Studio, and only the Studio, show the kids app's `/preview` page inside the editor | No site may embed the kids app (`frame-ancestors 'none'`) | Needed for the live preview; goes through a security review |

## 5. Milestones
Cards and dependencies: [roadmap](../08-delivery/roadmap-tasks.md#m8-redesign-shared-pieces-and-the-lesson). Each milestone ships alone and ends with a security review and a milestone review.

| Milestone | Work | Done when |
|---|---|---|
| **M8** Shared pieces and the lesson | Nunu pictures, SVG icons, speech bubble and bottom bar, the lesson screen, five activity types, lesson end | Every lesson completes in e2e on phone, iPad and desktop, in EN and VI, with no answer cut off |
| **M9** Kids world and parent area | Welcome, map, island path, stickers; then sign-up, children, progress, settings, waiting, renew, break and time-up | The map works by keyboard and screen reader; first load stays within 3 s on 3G; stack e2e passes |
| **M10** Studio | Home, lesson list, editor with live preview, media, voices | Admin and stack e2e tests pass |

M8 comes first because children spend most of their time in lessons, and the cut-off answer is a real fault.

**Before the pilot:** M8 and M9 should be finished before the first pilot family (M7-03), so families test the design that will stay. M7-03 already waits for the deploy and the lawyer.

## 6. Technical notes
- **Kids JS budget:** 150 KB; the last recorded size is 130 KB. The design needs no new library. Each Nunu pose is about 30 KB and must be cached for offline use.
- **First load:** on simulated 3G it already takes 2.7–3.0 s of the allowed 3 s. The new welcome screen must show its text and Start button first and load the map picture and Nunu after that.
- **API:** the staff lesson list returns only the level's internal id, so the Studio needs the island and level names added to it, then a new `packages/api-client`. It also cannot send stored pictures back or name them (M10-06).
- **Live preview:** the Studio already previews lessons through the kids app's `/preview` page. Show that page inside the editor instead of copying the player. Today `apps/kids/public/_headers` blocks this (`frame-ancestors 'none'`), so `/preview` alone would have to allow the Studio's address.
- **Tap to count** is new behavior in the counting activity, not a new activity type.
- **Existing tests** that look for today's layout will need updating with each phase, not weakening.

## 7. Limits of the prototype
- It is a design sample, not code to copy into the apps.
- Progress, lesson statuses and voices are samples. Speech uses the browser's own voice, if it has one.
- Uploading, the new-voice form, sign-in and the parent and access screens (except parent progress) are not drawn.
- The Nunu cutouts were made automatically from character sheet v2 and have slightly rough edges; M8-01 makes clean ones.
- New Vietnamese wording is a draft: `TODO(review-vi)`.
- `redesign-prototype/data.js` is generated from the real lessons by `build-data.mjs`. Delete the prototype folder when M10 is done.
