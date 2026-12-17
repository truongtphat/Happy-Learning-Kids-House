"""Compare EN/VI locale keys and list keys the kids app never references. Prints only problems."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
APP = ROOT / "apps" / "kids"
PLURAL = re.compile(r"_(zero|one|two|few|many|other)$")


def flatten(node, prefix=""):
    for key, value in node.items():
        path = f"{prefix}{key}"
        if isinstance(value, dict):
            yield from flatten(value, path + ".")
        else:
            yield PLURAL.sub("", path)


def keys(lang):
    data = json.loads((APP / "src" / "locales" / f"{lang}.json").read_text(encoding="utf-8"))
    return set(flatten(data))


def main():
    en, vi = keys("en"), keys("vi")
    problems = [f"missing in vi: {k}" for k in sorted(en - vi)] + [f"missing in en: {k}" for k in sorted(vi - en)]
    source = "\n".join(
        p.read_text(encoding="utf-8")
        for p in (APP / "src").rglob("*")
        if p.suffix in {".ts", ".tsx"} and ".test." not in p.name
    )
    for key in sorted(en):
        # dynamic keys such as t(`islands.${id}`) match by their static prefix
        parts = key.split(".")
        prefixes = [".".join(parts[: i + 1]) + "." for i in range(len(parts) - 1)]
        used = key in source or any(f"`{p}$" in source or f"'{p}' +" in source for p in prefixes)
        if not used:
            problems.append(f"possibly unused: {key}")
    if problems:
        print("\n".join(problems))
        return 1
    print(f"OK: {len(en)} keys, EN and VI match, all referenced")
    return 0


if __name__ == "__main__":
    sys.exit(main())
