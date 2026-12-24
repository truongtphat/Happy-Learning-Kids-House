"""Compare the locale keys of every language with English and list keys an app never references (kids and Studio). Prints only problems."""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
APPS = ("kids", "admin")
PLURAL = re.compile(r"_(zero|one|two|few|many|other)$")


def flatten(node, prefix=""):
    for key, value in node.items():
        path = f"{prefix}{key}"
        if isinstance(value, dict):
            yield from flatten(value, path + ".")
        else:
            yield PLURAL.sub("", path)


def keys(app, lang):
    data = json.loads((app / "src" / "locales" / f"{lang}.json").read_text(encoding="utf-8"))
    return set(flatten(data))


def check(name):
    app = ROOT / "apps" / name
    languages = sorted(path.stem for path in (app / "src" / "locales").glob("*.json"))
    en = keys(app, "en")
    problems = []
    for language in languages:
        other = keys(app, language)
        problems += [f"missing in {language}: {k}" for k in sorted(en - other)]
        problems += [f"missing in en: {k} (is in {language})" for k in sorted(other - en)]
    source = "\n".join(
        p.read_text(encoding="utf-8")
        for p in (app / "src").rglob("*")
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
        print("\n".join(f"{name}: {problem}" for problem in problems))
        return 1
    print(f"{name} OK: {len(en)} keys, {' and '.join(languages).upper().replace(' AND ', ' and ')} match, all referenced")
    return 0


if __name__ == "__main__":
    sys.exit(max([check(app) for app in APPS]))
