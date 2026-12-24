---
category: engineering
title: "Technical documentation"
status: decided
updated: 2026-12-24
related:
  - 04-architecture/overview.md
  - 06-decisions/decision-log.md
  - 07-engineering/coding-standards.md
---

# Technical documentation

**Rule from the user (2026-12-24): every important technical decision and technique is documented, and the documentation is kept up to date for the whole life of the project**, not only while it is first built. **Why:** the system must stay easy to understand, maintain, extend, repair and develop further, by people and by agents that have never seen it.

## What is where
| Question | Document |
|---|---|
| What are the parts, how do they fit? | [Overview](../04-architecture/overview.md) |
| How does a lesson get from the author to the child? | [Lesson journey](../04-architecture/lesson-journey.md) |
| What happens step by step? | [System flows](../04-architecture/system-flows.md) |
| Which folder does what? | [Module map](../04-architecture/module-map.md) |
| Which patterns, and why? | [Design patterns](../04-architecture/design-patterns.md) |
| Which libraries, and why? | [Tech stack](../04-architecture/tech-stack.md) |
| Which tables? How are they designed, and why? | [Data model](../04-architecture/data-model.md) · [Database design](../04-architecture/database-design.md) |
| What runs where, which settings, which outside services? | [Infrastructure](../04-architecture/infrastructure.md) |
| How is it kept safe? | [Security](../05-policies/security.md) |
| Something is broken | [Troubleshooting](troubleshooting.md) |
| What was decided when, instead of what? | [Decision log](../06-decisions/decision-log.md) |

## When you change this, update that
In the **same commit** as the code.

| Change | Update |
|---|---|
| Library added or removed | Tech stack: what it solves, why this one |
| Table, column, key or index | Data model with its diagram; technique or trade-off → database design |
| Feature folder | Module map |
| Steps or messages between parts | System flows: text **and** diagram |
| Anything a creator, child or adult does between creating and finishing a lesson | [Lesson journey](../04-architecture/lesson-journey.md): diagram, table **and** its test |
| New pattern, or one given up | Design patterns: problem and price |
| Setting, container, CI, outside service | Infrastructure |
| New error code, or a problem that took long to find | Troubleshooting |
| Choice between real alternatives | Decision log: also what was not chosen, and why |

## How to write it
1. **Say why, and what it costs.** The code already says what.
2. **Describe what exists.** Planned things are marked as planned and drawn with dashed lines.
3. Read the code before writing; do not write from memory.
4. Each fact in one place, linked from others. No version numbers or lists that the code already holds, unless a check compares them.
5. Diagrams are [Mermaid](https://mermaid.js.org) text inside the document: GitHub draws them, and changes can be reviewed. One idea per diagram, at most about 15 boxes. Look at it drawn before committing.

## How it stays true
| Check | When | What |
|---|---|---|
| `check_tech_docs.py` | Commit and CI | Libraries, tables, feature folders, settings, error codes and named code files in the documents match the code, both ways where possible |
| `check_docs.py` | Commit and CI | Links, index, front matter |
| Review of each card | Every task | The table above |
| Milestone review | Every milestone | Read flows, patterns, infrastructure against what changed; correct them before the merge |

A script cannot see whether a flow or a reason is still right. That is what the milestone review is for.
