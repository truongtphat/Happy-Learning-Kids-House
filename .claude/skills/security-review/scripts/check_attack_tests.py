"""Every number in the attack list has a test marked with it. Prints problems and what still waits.

A number may wait only while its card is not finished. `--strict` (the attack gate) allows none to wait.
"""
import re
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

ROOT = Path(__file__).resolve().parents[4]
ATTACK_LIST = ROOT / "docs/05-policies/ai-access-security.md"
TASKS = ROOT / "docs/08-delivery/tasks"
TESTS = ROOT / "api/tests"
FINISHED = {"review", "done"}
ROW = re.compile(r"^\| ([A-F]\d+) \|.*\| (M\d+-\w+) \|\s*$", re.M)
MARK = re.compile(r'Trait\(Attack\.Number, "([A-F]\d+)"\)')


def card_states():
    states = {}
    for card in TASKS.rglob("*.md"):
        text = card.read_text(encoding="utf-8")
        card_id = re.search(r"^id: (\S+)", text, re.M)
        state = re.search(r"^status: (\S+)", text, re.M)
        if card_id and state:
            states[card_id[1]] = state[1]
    return states


def main():
    strict = "--strict" in sys.argv
    attacks = dict(ROW.findall(ATTACK_LIST.read_text(encoding="utf-8")))
    marked = {number for test in TESTS.rglob("*.cs") if not {"bin", "obj"} & set(test.parts)
              for number in MARK.findall(test.read_text(encoding="utf-8"))}
    states = card_states()

    problems = [f"{number}: a test is marked with it, but it is not in the attack list" for number in sorted(marked - attacks.keys())]
    if not attacks:
        problems.append("no attacks found: did the table in ai-access-security.md change?")
    waiting = []
    for number, card in attacks.items():
        if number in marked:
            continue
        if card not in states:
            problems.append(f"{number}: its card {card} does not exist")
        elif strict or states[card] in FINISHED:
            problems.append(f"{number}: no test, card {card} is {states[card]}")
        else:
            waiting.append(number)

    for problem in problems:
        print(problem)
    print(f"attack tests: {len(attacks)} attacks, {len(marked & attacks.keys())} with a test, {len(waiting)} waiting")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
