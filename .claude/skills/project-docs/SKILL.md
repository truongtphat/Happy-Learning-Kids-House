---
name: project-docs
description: Create or update DreamyLearn project documentation in docs/, record decisions, and resolve open questions. Use whenever writing anything about the project (plans, specs, brainstorm results, design notes, decisions, answers to open questions), when the user decides something, or when a doc may be outdated, even if they don't say "doc".
---

# Project docs

The rules live in `docs/README.md` (categories, front-matter fields, allowed values). Read it only if you are unsure of a rule; the steps below are enough for normal work.

## New doc
1. Pick the category folder (`01-product`, `02-brand`, `03-content`, `04-architecture`, `05-policies`, `06-decisions`, `07-engineering`, `08-delivery`). Task cards follow `docs/08-delivery/task-template.md` instead. `00-ideas` is history: never edit it.
2. Use a kebab-case file name, one topic per file. Start with:
   ```yaml
   ---
   category: <folder category>
   title: "<Title>"
   status: draft|in-progress|decided|living
   updated: <today YYYY-MM-DD>
   related:
     - <path relative to docs/>
   ---
   ```
3. Link to other docs instead of copying their content, so each fact lives in one place.
4. Add the doc to the category table in `docs/README.md`.
5. Put images in `assets/` next to the doc, with a version number in the name (`-v1`).

## Decision made
1. Add a row to the **top** of `docs/06-decisions/decision-log.md`: date | decision | why | link.
2. Update the topic doc it affects (and `01-product/vision-and-decisions.md` if it's a key decision).
3. If it answers an item in `01-product/open-questions.md`, remove that item.

## Code, library, table, flow or setting changed
`docs/07-engineering/technical-documentation.md` says which technical document changes with it. Read the code first, say why and what it costs, mark planned things as planned. Diagrams are Mermaid; look at them drawn. Then run:
```
python .claude/skills/project-docs/scripts/check_tech_docs.py
```

## Any doc change
Bump `updated` (and `status` if needed), then run:
```
python .claude/skills/project-docs/scripts/check_docs.py
```
It prints only problems. Fix them until it prints `OK`.
