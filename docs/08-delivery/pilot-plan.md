---
category: delivery
title: "M7 pilot plan, observation guide and parent feedback form"
status: decided
updated: 2026-12-25
related:
  - 01-product/mvp-scope-and-roadmap.md
  - 08-delivery/roadmap-tasks.md
  - 05-policies/child-safety-and-privacy.md
  - 05-policies/privacy-notice.md
---

# M7 pilot plan

## Goal
Learn whether children aged 6–8 can use DreamyLearn **on their own**, enjoy it, and whether parents trust it. Find and fix the top issues. This is not a launch: 5–10 families, invited by the user.

## Preconditions
Do them in this order; the first family can only be invited when all are done. The first two are the longest (outside parties), so start them early.
1. Privacy notice final and lawyer-reviewed; the sign-up consent text updated to match.
2. Vietnamese text reviewed by a native speaker.
3. An adult opens the app for each child, with access passes ([spec](../01-product/child-access-spec.md), cards M7-07 to M7-14).
4. Deployed app reachable by families (M3-10, M3-11 done).
5. Real-device accessibility and performance pass done (M6-05, M6-06 manual part) on the deployed app.

## Definitions
- **Without help:** the child finishes the first lesson (all activities, reaching the completion screen) and the adult never touches the screen, points, reads a prompt aloud or says what to tap. Hints from the app (audio, Nunu) are not help. Re-asking the child "What do you think?" is not help. If the adult steps in, record the time and the reason (see "Help" below); that session does not count toward the 70 % criterion.
- **Second session:** a new play session on a different day within 7 days of the first.

## Participants
- 5–10 families, at least 3 with a Vietnamese-speaking child and 2 with an English-first child.
- Mix of devices: phone, iPad, low-end Android, desktop.
- Parent gives consent first, in writing (a signed or emailed "yes" to the privacy notice and to being observed). Consent records are kept by the user outside this repository and outside the app database, in a private folder with restricted access, and are deleted when the pilot findings are final. No child name, photo or recording is stored: use a nickname and a family code (F01…F10) in all notes; the table that links a family code to a person lives with the consent records, not in the repo.

## Session format (about 30 minutes, at home or by video call)
1. Parent signs up, adds a child and opens the app for them with an access pass (observer watches, no help unless stuck for more than 2 minutes).
2. Child plays freely for 15 minutes. The adult stays quiet and only observes.
3. Short parent feedback form (below). Short, kind questions to the child ("Which part did you like?").
4. A second, unobserved week: the family uses it as they like; usage metrics (M7-02) show what stuck.

## Observation guide
Note facts, not opinions. One line per event, with a timestamp.

| Area | Watch for |
|---|---|
| First screen | Does the child know what to tap without help? Do they tap Nunu or the island? |
| Navigation | Can they get from map to island to lesson and back? Do they get lost? |
| Activities | Which of the nine formats does a child understand alone, and which cause hesitation, mis-taps or repeated failures? |
| Typed answers | Can the child find the letters and marks on the keyboard? Does a right answer ever count as wrong? Write it down word for word. |
| Scenes | Does the child look at the question or at the scenery? Do they wait for the celebration to end, or tap Next? |
| Art corner | Does it help the child come back to lessons, or replace them? Does the crayon follow the finger? Does a resting hand leave marks? |
| Language lessons | Does the child understand the question? It is in the language being taught, without a translation. Do the pictures help, or does an adult explain it? |
| Audio | Do they tap to hear it? Missing or unclear voice? |
| Reading | Do they read the text or rely on audio and pictures? |
| Emotion | Smiles, frustration, boredom, asking to stop. Any copy that feels like shame. |
| Help | When did the adult have to step in, and why? |
| Parent area | Is the gate understood? Can the parent find progress and set the time limit? |
| Technical | Slow loads, offline behavior, crashes, layout problems on the device. |

## Parent feedback form (answers: 1–5 plus free text; EN and VI)
1. My child could start playing without my help. (1–5)
2. My child asked to play again. (1–5)
3. The lessons were the right difficulty. (1–5: too hard … too easy)
4. I understood what my child learned from the dashboard. (1–5)
5. I felt my child's data was safe. (1–5)
6. What did your child enjoy most?
7. What confused or frustrated your child?
8. What would make you use it every week?
9. Anything that felt unsuitable for a child?
10. Did you make a path? Why, or why not?

### Vietnamese version
<!-- TODO(review-vi): draft, needs a native review before the first family gets it. -->
Trả lời câu 1–5 theo thang điểm: 1 = hoàn toàn không đồng ý, 5 = hoàn toàn đồng ý. Riêng câu 3: 1 = quá khó, 5 = quá dễ.
1. Con tôi có thể bắt đầu chơi mà không cần tôi giúp. (1–5)
2. Con tôi muốn được chơi lại. (1–5)
3. Độ khó của các bài học với con tôi. (1 = quá khó … 5 = quá dễ)
4. Tôi hiểu con đã học được gì qua trang tiến độ. (1–5)
5. Tôi thấy yên tâm về dữ liệu của con. (1–5)
6. Con thích điều gì nhất?
7. Điều gì làm con bối rối hoặc khó chịu?
8. Điều gì sẽ khiến gia đình dùng ứng dụng hằng tuần?
9. Có điều gì anh/chị thấy không phù hợp với trẻ em không?
10. Anh/chị có tạo lộ trình học không? Vì sao có, hoặc vì sao không?

Free-text answers stay in the pilot notes, not in the app database.

## Success criteria (a guide, not a gate)
With 5–10 families each family is 10–20 % of the result, so read these as rough signals and report counts ("4 of 6"), not only percentages.
- At least 70 % of children complete a first lesson without adult help.
- At least 60 % of families come back for a second session in the week.
- No safety or privacy concern raised by any parent.
- Top five issues triaged into fix cards (M7-04).

## Usage metrics (M7-02)
First-party, anonymous and aggregate only: lessons started and completed, activity retry counts, sessions, device class, load time. No child identity, no third-party SDK, no cross-site tracking ([policy](../05-policies/child-safety-and-privacy.md)). Parents are told in the privacy notice.

### Reading the numbers
Run on the server's database. Counts are totals for all families together.

```sql
-- Totals per week
SELECT date_trunc('week', day)::date AS week, name, bucket, device, sum(count) AS total
FROM metric_counter GROUP BY 1, 2, 3, 4 ORDER BY 1, 2, 3, 4;

-- Which activity types cause the most wrong answers
SELECT bucket, sum(count) AS retries
FROM metric_counter WHERE name = 'activity_retry' GROUP BY bucket ORDER BY retries DESC;
```

## Output
A findings list per family code, triaged by severity (blocks play, confusing, polish), then fix cards for M7-04. Record decisions in the decision log.
