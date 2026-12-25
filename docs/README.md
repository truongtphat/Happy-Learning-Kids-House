---
category: index
title: "Documentation index"
status: living
updated: 2026-12-25
related: []
---

# DreamyLearn documentation

DreamyLearn (working name) is an offline-first, bilingual (EN default, VI) learning PWA for children aged 6–8. Children explore a world map with **Nunu the capybara**, visit islands and complete short lessons.

All project knowledge lives in this folder, organized by category. **Start with `01-product/vision-and-decisions.md`.**

## Categories

| Folder | What goes here | Documents |
|---|---|---|
| `00-ideas/` | Raw brainstorming and early session notes. Kept as history and not updated | [DreamyLearn_Session_Summary](00-ideas/DreamyLearn_Session_Summary.md) (visual/UX direction) |
| `01-product/` | What we build and why: vision, decisions, scope, roadmap, open questions | [Vision & decisions](01-product/vision-and-decisions.md) · [MVP scope & roadmap](01-product/mvp-scope-and-roadmap.md) · [Open questions](01-product/open-questions.md) · [M6 parent area spec](01-product/m6-parent-area-spec.md) · [Child access spec](01-product/child-access-spec.md) · [Custom learning paths (proposal)](01-product/custom-learning-paths-spec.md) · [Art corner spec](01-product/art-corner-spec.md) · [Learning record](01-product/learning-record-spec.md) · [Scene maker design](01-product/scene-maker-spec.md) · [AI access (MCP)](01-product/ai-access-spec.md) · [More languages (proposal)](01-product/more-languages-spec.md) · [More question formats](01-product/question-types-spec.md) |
| `02-brand/` | Identity: mascot, name, visual style, art production | [Mascot: Nunu](02-brand/mascot-nunu.md) · [Naming & trademark](02-brand/naming-and-trademark.md) · [UX/UI guidelines](02-brand/ux-ui-guidelines.md) · [Color & eye comfort](02-brand/color-and-eye-comfort.md) · [Redesign plan](02-brand/redesign-plan.md) (with prototype) |
| `03-content/` | Learning content: languages, audio, curriculum, lesson format, authoring workflow | [Bilingual model](03-content/bilingual-model.md) · [Audio & voices](03-content/audio-and-voices.md) · [Text-to-speech options](03-content/text-to-speech-options.md) · [Curriculum](03-content/curriculum.md) · [Curriculum codes](03-content/curriculum-codes.md) · [MVP lesson outline](03-content/mvp-lesson-outline.md) · [Grade 1 outline](03-content/grade-1-outline.md) · [Lesson pack format](03-content/lesson-pack-format.md) · [Content workflow](03-content/content-workflow.md) · [Making scenes](03-content/making-scenes.md) · [Designing with your own AI tool](03-content/designing-with-ai.md) |
| `04-architecture/` | How it is built: architecture, stack, data, hosting | [Overview & performance](04-architecture/overview.md) · [**Journey of a lesson**](04-architecture/lesson-journey.md) · [System flows](04-architecture/system-flows.md) · [Module map](04-architecture/module-map.md) · [Design patterns](04-architecture/design-patterns.md) · [Tech stack & repo layout](04-architecture/tech-stack.md) · [Data model](04-architecture/data-model.md) · [Database design rules](04-architecture/database-design.md) · [Infrastructure & integrations](04-architecture/infrastructure.md) · [Hosting](04-architecture/hosting.md) |
| `05-policies/` | Rules we must follow: child safety, privacy, legal | [Child safety & privacy](05-policies/child-safety-and-privacy.md) · [Security](05-policies/security.md) · [Privacy notice + legal checklist](05-policies/privacy-notice.md) |
| `06-decisions/` | Decision log: what was decided, when and why | [Decision log](06-decisions/decision-log.md) |
| `07-engineering/` | How we write code: standards, naming, comments, testing, refactoring | [Coding standards](07-engineering/coding-standards.md) · [Testing & safe refactoring](07-engineering/testing-and-refactoring.md) · [Technical documentation](07-engineering/technical-documentation.md) · [Troubleshooting](07-engineering/troubleshooting.md) · [Project skills](07-engineering/skills.md) · [README maintenance](07-engineering/readme-maintenance.md) |
| `08-delivery/` | How work gets done: execution process, live status, task breakdown, task cards (`tasks/mN/`, indexed in the roadmap) | [**Status (start here when executing)**](08-delivery/status.md) · [Execution model](08-delivery/execution-model.md) · [Roadmap tasks](08-delivery/roadmap-tasks.md) · [Task templates](08-delivery/task-template.md) · [M7 pilot plan](08-delivery/pilot-plan.md) · [M12 plan](08-delivery/m12-plan.md) · [M13 plan](08-delivery/m13-plan.md) · [M14 plan](08-delivery/m14-plan.md) · [M15 plan](08-delivery/m15-plan.md) · [M16 plan](08-delivery/m16-plan.md) · [M18 plan](08-delivery/m18-plan.md) · [M20 plan](08-delivery/m20-plan.md) · [M21 plan](08-delivery/m21-plan.md) · [Languages plan (proposal)](08-delivery/languages-plan.md) · [AI access security](05-policies/ai-access-security.md) |

## Rules for writing docs
1. **Put every new doc in the matching category folder.** If none fits, add a new numbered folder and list it here.
2. **One topic per file**, with lowercase-kebab-case names (`audio-and-voices.md`). Images and other files go in an `assets/` folder next to the doc that uses them, with a version number (`nunu-character-sheet-v1.png`).
3. **Add each new doc to the table above.**
4. **Record each decision** in `06-decisions/decision-log.md` (date, decision, why), then update the related topic doc.
5. When an open question is answered, move it from `01-product/open-questions.md` into the decision log.
6. Link between docs with relative links instead of copying text, so each fact lives in one place.
7. **Every doc starts with front-matter metadata** (see below). Update `updated` and `status` whenever you change a doc.

## Doc metadata (front-matter)

Every `.md` file in `docs/` begins with:

```yaml
---
category: content            # see the category values below
title: "Audio & voices"      # always in double quotes
status: decided              # see the status values below
updated: 2026-12-15          # YYYY-MM-DD of the last meaningful change
related:                     # paths relative to docs/ ([] if none)
  - 03-content/lesson-pack-format.md
---
```

| Field | Allowed values |
|---|---|
| `category` | `index`, `ideas`, `product`, `brand`, `content`, `architecture`, `policies`, `decisions`, `engineering`, `delivery` (must match the folder) |
| Task cards (`08-delivery/tasks/`) | Extra fields `id`, `milestone`, `wave`, `depends_on`, `model`, `owns`; `status` is `todo`, `in-progress`, `review`, `done` or `blocked` (see the [task template](08-delivery/task-template.md)) |
| `status` | `draft` (being written), `in-progress` (partly decided), `decided` (agreed; change only through the decision log), `living` (updated continuously, e.g. logs and lists), `history` (kept for reference, do not edit), `deprecated` (replaced; link to the replacement) |
