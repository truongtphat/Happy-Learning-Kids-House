"""Compare the technical docs with the code: libraries, tables, feature folders, settings, error codes, named code files.
Prints only problems, then one summary line."""
import json
import re
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

ROOT = Path(__file__).resolve().parents[4]
ARCHITECTURE = ROOT / "docs" / "04-architecture"
API = ROOT / "api" / "src" / "DreamyLearn.Api"
FEATURE_FOLDERS = ("apps/kids/src/features", "apps/admin/src/features", "api/src/DreamyLearn.Api/Features")
CODE = re.compile(r"`([^`\n]+)`")
NOT_IN_USE = "## Decided, not in use"


def read(path):
    return path.read_text(encoding="utf-8")


def tracked(*patterns):
    listed = subprocess.run(["git", "ls-files", "--cached", "--others", "--exclude-standard", "--", *patterns],
                            cwd=ROOT, capture_output=True, text=True, encoding="utf-8", check=True).stdout.split("\n")
    return [ROOT / line for line in listed if line and (ROOT / line).exists()]


def section(text, heading):
    start = text.find(heading)
    if start < 0:
        return ""
    end = text.find("\n## ", start + 1)
    return text[start:end if end >= 0 else len(text)]


def first_column(text):
    return {name for line in text.splitlines() if line.startswith("| `") for name in CODE.findall(line.split("|")[1])}


def compare(problems, doc, what, documented, actual):
    problems += [f"{doc}: {what} missing: {name}" for name in sorted(actual - documented)]
    problems += [f"{doc}: {what} not in the code: {name}" for name in sorted(documented - actual)]


def installed_libraries():
    names = set()
    for path in tracked("*package.json"):
        manifest = json.loads(read(path))
        for group in ("dependencies", "devDependencies"):
            names |= {name for name, version in manifest.get(group, {}).items()
                      if not version.startswith("workspace:") and not name.startswith("@types/")}
    return names | set(re.findall(r'PackageVersion Include="([^"]+)"', read(ROOT / "api" / "Directory.Packages.props")))


def check_libraries(problems):
    in_use = read(ARCHITECTURE / "tech-stack.md").split(NOT_IN_USE)[0]
    compare(problems, "tech-stack.md", "library", first_column(in_use), installed_libraries())


def check_tables(problems):
    snapshot = read(API / "Data" / "Migrations" / "DreamyLearnDbContextModelSnapshot.cs")
    tables = set(re.findall(r'ToTable\("([a-z_]+)"', snapshot))
    listed = section(read(ARCHITECTURE / "data-model.md"), "## Tables")
    compare(problems, "data-model.md", "table", set(re.findall(r"(?m)^([a-z_]+) *\(", listed)), tables)


def check_features(problems):
    module_map = read(ARCHITECTURE / "module-map.md")
    for folder in FEATURE_FOLDERS:
        base = ROOT / folder
        actual = {path.relative_to(base).parts[0] for path in tracked(folder) if len(path.relative_to(base).parts) > 1}
        documented = {name for part in re.split(r"(?m)^## ", module_map) if f"`{folder}/`" in part.split("\n")[0]
                      for name in first_column(part)}
        compare(problems, "module-map.md", f"folder in {folder}", documented, actual)


def check_settings(problems):
    documented = first_column(section(read(ARCHITECTURE / "infrastructure.md"), "## Settings"))
    in_code = set(re.findall(r"(?m)^([A-Za-z_]+)=", read(ROOT / ".env.example")))
    for path in tracked("apps/**/*.ts", "apps/**/*.tsx"):
        in_code |= set(re.findall(r"env\.(VITE_[A-Z_]+)", read(path)))
    problems += [f"infrastructure.md: setting missing: {name}" for name in sorted(in_code - documented)]
    problems += [f"infrastructure.md: setting not in the code: {name}" for name in sorted(documented - in_code)
                 if name.startswith("VITE_")]


def check_error_codes(problems):
    table = section(read(ROOT / "docs" / "07-engineering" / "troubleshooting.md"), "## API answers")
    code = "\n".join(read(path) for path in tracked("api/src/**/*.cs"))
    problems += [f"troubleshooting.md: error code not in the code: {name}"
                 for name in sorted(first_column(table)) if f'"{name}"' not in code]


def check_named_files(problems):
    names = {path.name for path in tracked("apps", "api", "packages", "content", "infra")}
    for doc in ("lesson-journey.md", "system-flows.md", "design-patterns.md"):
        named = {name for name in CODE.findall(read(ARCHITECTURE / doc)) if re.fullmatch(r"[\w./-]+\.(tsx?|cs)", name)}
        problems += [f"{doc}: file not in the code: {name}" for name in sorted(named) if name.split("/")[-1] not in names]


def main():
    problems = []
    for check in (check_libraries, check_tables, check_features, check_settings, check_error_codes, check_named_files):
        check(problems)
    if problems:
        print("\n".join(problems))
        print("What to update: docs/07-engineering/technical-documentation.md")
        sys.exit(1)
    print("OK: technical docs match the code")


if __name__ == "__main__":
    main()
