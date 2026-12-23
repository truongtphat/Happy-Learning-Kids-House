---
name: i18n-check
description: Find missing or unused EN/VI UI strings in the kids app and the Studio. Use after adding or changing screens, components or locale keys, before a milestone review, or when the user mentions translations, missing keys or Vietnamese text.
---

# i18n check

Rules: AGENTS.md (no hard-coded user-facing strings; add `en.json` and `vi.json` in the same change; mark machine translations `// TODO(review-vi)`). Vietnamese calls the child "con", never "em", when speaking to them, and says "ảnh đại diện" for avatar.

1. Run `python .claude/skills/i18n-check/scripts/i18n_check.py`. It checks `apps/kids` and `apps/admin` and prints only problems: keys missing in one language and keys no source file references. Plural keys (`_one`, `_other`) count once.
2. "possibly unused" can be a dynamic key (`` t(`islands.${id}`) ``): the script recognises that pattern; for anything else grep before deleting.
3. Lesson text is not in these files: it is `{ en, vi }` in the lesson pack (checked by `pnpm --filter @dreamylearn/content validate`).
