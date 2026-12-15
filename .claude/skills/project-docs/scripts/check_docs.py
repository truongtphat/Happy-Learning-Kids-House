"""Validate docs/: front-matter, index coverage and relative links. Prints only problems."""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

DOCS = Path(__file__).resolve().parents[4] / "docs"
CATEGORIES = {"index", "ideas", "product", "brand", "content", "architecture",
              "policies", "decisions", "engineering", "delivery"}
STATUSES = {"draft", "in-progress", "decided", "living", "history", "deprecated"}
TASK_STATUSES = {"todo", "in-progress", "review", "done", "blocked"}
TASK_FIELDS = ("id", "milestone", "feature", "type", "wave", "depends_on", "model", "owns")
FOLDER_CATEGORY = {"00-ideas": "ideas", "01-product": "product", "02-brand": "brand",
                   "03-content": "content", "04-architecture": "architecture",
                   "05-policies": "policies", "06-decisions": "decisions",
                   "07-engineering": "engineering", "08-delivery": "delivery"}
LINK = re.compile(r"\]\(([^)#\s]+)(?:#[^)]*)?\)")


def parse_front_matter(text):
    if not text.startswith("---\n"):
        return None
    block = text[4:text.find("\n---", 4)]
    fields, related = {}, []
    for line in block.splitlines():
        if line.startswith("  - "):
            related.append(line[4:].strip())
        elif ":" in line:
            key, value = line.split(":", 1)
            fields[key.strip()] = value.strip()
    fields["related_list"] = related
    return fields


def check_doc(path, problems):
    rel = path.relative_to(DOCS).as_posix()
    text = path.read_text(encoding="utf-8")
    meta = parse_front_matter(text)
    if meta is None:
        problems.append(f"{rel}: missing front-matter")
        return
    for field in ("category", "title", "status", "updated", "related"):
        if field not in meta:
            problems.append(f"{rel}: missing '{field}'")
    expected = FOLDER_CATEGORY.get(rel.split("/")[0], "index" if rel == "README.md" else None)
    if meta.get("category") not in CATEGORIES:
        problems.append(f"{rel}: unknown category '{meta.get('category')}'")
    elif expected and meta["category"] != expected:
        problems.append(f"{rel}: category '{meta['category']}' does not match folder ('{expected}')")
    is_task = "/tasks/" in rel
    if meta.get("status") not in (TASK_STATUSES if is_task else STATUSES):
        problems.append(f"{rel}: unknown status '{meta.get('status')}'")
    if is_task:
        for field in TASK_FIELDS:
            if field not in meta:
                problems.append(f"{rel}: task card missing '{field}'")
    if not meta.get("title", "").startswith('"'):
        problems.append(f"{rel}: title must be in double quotes")
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", meta.get("updated", "")):
        problems.append(f"{rel}: 'updated' must be YYYY-MM-DD")
    for target in meta["related_list"]:
        if not (DOCS / target).exists():
            problems.append(f"{rel}: related path not found: {target}")
    in_code = False
    for line in text.splitlines():
        if line.startswith("```"):
            in_code = not in_code
        if in_code:
            continue
        for target in LINK.findall(re.sub(r"`[^`]*`", "", line)):
            if target.startswith(("http://", "https://", "mailto:")):
                continue
            if not (path.parent / target).resolve().exists():
                problems.append(f"{rel}: broken link: {target}")


def main():
    problems = []
    docs = sorted(DOCS.rglob("*.md"))
    for doc in docs:
        check_doc(doc, problems)
    index = (DOCS / "README.md").read_text(encoding="utf-8")
    roadmap = DOCS / "08-delivery" / "roadmap-tasks.md"
    roadmap_text = roadmap.read_text(encoding="utf-8") if roadmap.exists() else ""
    for doc in docs:
        rel = doc.relative_to(DOCS).as_posix()
        if "/tasks/" in rel:
            card = rel.removeprefix("08-delivery/")
            if f"({card})" not in roadmap_text:
                problems.append(f"08-delivery/roadmap-tasks.md: missing link to {card}")
        elif rel != "README.md" and f"({rel})" not in index:
            problems.append(f"README.md: index is missing {rel}")
    if problems:
        print("\n".join(problems))
        sys.exit(1)
    print(f"OK: {len(docs)} docs valid")


if __name__ == "__main__":
    main()
