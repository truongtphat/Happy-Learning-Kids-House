"""Check that AGENTS.md (the always-loaded rules file) stays accurate and small.
Prints only problems, then one summary line."""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

ROOT = Path(__file__).resolve().parents[4]
AGENTS = ROOT / "AGENTS.md"
SKILLS = ROOT / ".claude" / "skills"
MAX_LINES = 80  # AGENTS.md is loaded into every session; keep it cheap
PATH_IN_CODE = re.compile(r"`((?:docs|\.claude|apps|packages|api|content|infra)/[^`*\s]*)`")
SKILL_NAME = re.compile(r"`([a-z]+(?:-[a-z]+)+)` skill")


def main():
    problems = []
    text = AGENTS.read_text(encoding="utf-8")
    line_count = len(text.splitlines())
    if line_count > MAX_LINES:
        problems.append(f"AGENTS.md has {line_count} lines (max {MAX_LINES}); move detail into docs and link it")
    for path in sorted(set(PATH_IN_CODE.findall(text))):
        planned_code = path.split("/")[0] in {"apps", "packages", "api", "content", "infra"}
        if not planned_code and not (ROOT / path.rstrip("/")).exists():
            problems.append(f"AGENTS.md references a missing path: {path}")
    for name in sorted(set(SKILL_NAME.findall(text))):
        if not (SKILLS / name / "SKILL.md").exists():
            problems.append(f"AGENTS.md references a missing skill: {name}")
    for skill_file in sorted(SKILLS.glob("*/SKILL.md")):
        name = skill_file.parent.name
        registry = (ROOT / "docs" / "07-engineering" / "skills.md").read_text(encoding="utf-8")
        if f"`{name}`" not in registry:
            problems.append(f"skill '{name}' is missing from docs/07-engineering/skills.md")
    if problems:
        print("\n".join(problems))
        sys.exit(1)
    print(f"OK: AGENTS.md {line_count}/{MAX_LINES} lines, references and skill registry valid")


if __name__ == "__main__":
    main()
