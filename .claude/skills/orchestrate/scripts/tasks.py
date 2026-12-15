"""Task cards helper. Usage:
  tasks.py status [MILESTONE]    one line per task
  tasks.py ready                 todo tasks whose dependencies are done (+ owns-overlap warnings)
  tasks.py set ID STATUS         update a card's status and 'updated' date
"""
import datetime
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

TASKS = Path(__file__).resolve().parents[4] / "docs" / "08-delivery" / "tasks"
STATUSES = {"todo", "in-progress", "review", "done", "blocked"}


def parse_list(value):
    return [item.strip() for item in value.strip("[] ").split(",") if item.strip()]


def load_cards():
    cards = {}
    for path in sorted(TASKS.rglob("*.md")):
        text = path.read_text(encoding="utf-8")
        block = text[4:text.find("\n---", 4)]
        meta = dict(line.split(":", 1) for line in block.splitlines()
                    if ":" in line and not line.startswith(" "))
        meta = {key.strip(): value.strip() for key, value in meta.items()}
        meta["path"] = path
        meta["depends_on"] = parse_list(meta.get("depends_on", ""))
        meta["owns"] = parse_list(meta.get("owns", ""))
        cards[meta["id"]] = meta
    return cards


def print_card(card, note=""):
    title = card["title"].strip('"')
    rel = card["path"].relative_to(TASKS.parents[1]).as_posix()
    print(f"{card['id']:7} {card['status']:11} W{card['wave']:2} {card.get('type', ''):6} {card['model']:6} {title}  ({rel}){note}")


def overlaps(a, b):
    return any(x == y or x.startswith(y) or y.startswith(x)
               for x in a["owns"] for y in b["owns"] if x.endswith("/") or y.endswith("/") or x == y)


def cmd_status(cards, milestone=None):
    for card in cards.values():
        if milestone is None or card["milestone"] == milestone:
            print_card(card)


def cmd_ready(cards):
    ready = [c for c in cards.values() if c["status"] == "todo"
             and all(cards.get(d, {}).get("status") == "done" for d in c["depends_on"])]
    if not ready:
        print("No ready tasks.")
    for card in ready:
        print_card(card)
    for i, a in enumerate(ready):
        for b in ready[i + 1:]:
            if overlaps(a, b):
                print(f"WARNING: {a['id']} and {b['id']} own overlapping paths; don't run them in parallel")


def cmd_set(cards, task_id, status):
    if status not in STATUSES:
        sys.exit(f"Unknown status '{status}'. Use one of: {', '.join(sorted(STATUSES))}")
    card = cards.get(task_id) or sys.exit(f"Unknown task '{task_id}'")
    text = card["path"].read_text(encoding="utf-8")
    text = re.sub(r"^status: .*$", f"status: {status}", text, count=1, flags=re.M)
    text = re.sub(r"^updated: .*$", f"updated: {datetime.date.today()}", text, count=1, flags=re.M)
    card["path"].write_text(text, encoding="utf-8", newline="\n")
    print(f"{task_id} → {status}")


def main():
    args = sys.argv[1:]
    cards = load_cards()
    if not args or args[0] == "status":
        cmd_status(cards, args[1] if len(args) > 1 else None)
    elif args[0] == "ready":
        cmd_ready(cards)
    elif args[0] == "set" and len(args) == 3:
        cmd_set(cards, args[1], args[2])
    else:
        sys.exit(__doc__)


if __name__ == "__main__":
    main()
