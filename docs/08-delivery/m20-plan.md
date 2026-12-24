---
category: delivery
title: "M20 plan: lessons with a language"
status: decided
updated: 2026-12-24
related:
  - 01-product/more-languages-spec.md
  - 03-content/bilingual-model.md
  - 04-architecture/database-design.md
  - 08-delivery/m18-plan.md
  - 08-delivery/roadmap-tasks.md
---


# M20 plan: lessons with a language

**The user chose on 2026-12-24 to do this right after M18, before M14. Approved on 2026-12-24 without a help button ([M20-00](tasks/m20/m20-00-approve-plan.md)).**

## Goal
1. **Questions and answers are in the same language** ([rule](../03-content/bilingual-model.md#questions-and-answers)).
2. Whoever creates a lesson in the Studio says what it teaches ([spec](../01-product/more-languages-spec.md#the-language-of-a-lesson)).
3. The database gaps found on 2026-12-24 are closed ([findings 1 to 6](../04-architecture/database-design.md#findings-2026-12-24)).

Try it: [prototype](../02-brand/languages-prototype/index.html), Studio → New lesson.

## What changes
| Today | After M20 |
|---|---|
| In a language lesson the question follows the child, the answers follow the lesson | Both follow the lesson. Math stays as it is: both follow the child |
| Lessons come only from the import | "New lesson" in the Studio, in a level that fits its language |
| Signing out and account deletion search every session | They use an index; expired sessions are deleted |

## Order of work
| Wave | Cards |
|---|---|
| 1 | M20-00 your approval |
| 2 | M20-01 database · M20-04 kids: one language per question |
| 3 | M20-02 API: create a lesson · M20-05 content: the four mixed questions |
| 4 | M20-03 Studio: new lesson |
| 5 | M20-TA gate |
| 6–7 | M20-06 security review · M20-07 milestone review |

## New texts
Approved by the user on 2026-12-24 with the plan.

| Where | Key | English | Tiếng Việt |
|---|---|---|---|
| Studio | `newLesson.title` | New lesson | Bài học mới |
| Studio | `newLesson.teaches` | What does this lesson teach? | Bài học này dạy gì? |
| Studio | `newLesson.subject` | A subject, such as Math | Một môn học, ví dụ Toán |
| Studio | `newLesson.subjectHelp` | Everything is in the child's own language. | Mọi nội dung đều bằng ngôn ngữ của bé. |
| Studio | `newLesson.language` | A language | Một ngôn ngữ |
| Studio | `newLesson.languageHelp` | Questions and answers are in that language. | Câu hỏi và câu trả lời đều bằng ngôn ngữ đó. |
| Studio | `newLesson.level` | Level | Cấp độ |
| Studio | `newLesson.create` | Create the draft | Tạo bản nháp |
| Studio | `lessons.teaches` | Teaches | Dạy |
| Studio | `editor.preview.childLanguage` | Child's language | Ngôn ngữ của bé |

**Added while building, please check at the review:**

| Where | Key | English | Tiếng Việt |
|---|---|---|---|
| Studio | `lessons.onlyFirst` | The list shows the first 1000 lessons only. | Danh sách chỉ hiện 1000 bài học đầu tiên. |
| Studio | `lessons.errors.placeMismatch` | The lesson no longer matches its level. Its place and language cannot be changed. | Bài học không còn khớp với cấp độ. Không thể đổi vị trí và ngôn ngữ của bài học. |
| Studio | `lessons.errors.invalidTitle` | Write a title in both languages: one line, up to 80 characters, without "<". | Hãy viết tiêu đề bằng cả hai ngôn ngữ: một dòng, tối đa 80 ký tự, không có "<". |

**Four questions** are replaced, because they ask for a translation and so need two languages ([M20-05](tasks/m20/m20-05-mixed-questions.md)).

## Out of scope
A help button that shows the question in the child's language (removed by the user on 2026-12-24). New levels and full checks of lesson content on the server ([M16-02](tasks/m16/m16-02-lessons-api.md)), other languages ([M19](languages-plan.md)), lessons by parents and teachers ([lesson maker](../01-product/custom-learning-paths-spec.md)), changing the language of an existing lesson, voices.

## Effect on other plans
- **[M21](m21-plan.md)** follows M20, then M14.
- **M16-02** no longer creates lessons; it extends what M20-02 builds.
- **M19** adds its languages to the same form. Questions of lessons that teach a language need no translation.

## Risks
| Risk | Answer |
|---|---|
| A child of 6 does not understand an English question, and there is no sound yet | Short, simple questions with pictures; an adult sits beside the child; watch it in the pilot. Sound is [open question 6](../01-product/open-questions.md) |
| Existing data breaks a new unique key | The migration checks first and stops with a clear message |
| Studio lessons and the import collide | The import finds lessons by name in the whole app and stops when a name belongs to another level |
