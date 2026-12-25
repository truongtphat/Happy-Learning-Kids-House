"""Run every available security scanner. Prints only findings, then one summary line.
Exit code 1 if any scanner reports a problem."""
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

ROOT = Path(__file__).resolve().parents[4]
SECRET_PATTERNS = re.compile(
    r"(AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{40,}"
    r"|xox[baprs]-[A-Za-z0-9-]{10,}|dlk_[A-Za-z0-9_-]{43}|-----BEGIN [A-Z ]*PRIVATE KEY-----"
    r"|(?i:(password|secret|api[_-]?key|token)\s*[:=]\s*['\"][^'\"\s]{12,}['\"]))")
ALLOWED_VALUES = ("change-me", "example", "placeholder", "dummy", "your-")


def run(cmd):
    cmd = [shutil.which(cmd[0]) or cmd[0], *cmd[1:]]  # resolves pnpm.cmd shims on Windows
    result = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    return result.returncode, (result.stdout + result.stderr).strip()


def is_secret(line):
    match = SECRET_PATTERNS.search(line)
    return bool(match) and not any(value in match.group(0).lower() for value in ALLOWED_VALUES)


def scan_secrets():
    if shutil.which("gitleaks"):
        code, out = run(["gitleaks", "git", "--redact", "--no-banner", "-v"])
        return "gitleaks", code == 0, out
    if shutil.which("docker"):
        code, out = run(["docker", "run", "--rm", "-v", f"{ROOT}:/repo", "zricethezav/gitleaks:latest",
                         "git", "/repo", "--redact", "--no-banner"])
        if not re.search(r"failed to connect|cannot connect|error during connect", out, re.I):
            return "gitleaks (docker)", code == 0, out
    hits = []
    _, history = run(["git", "log", "-p", "--all", "--no-color", "--unified=0"])
    added = [line[1:] for line in history.splitlines() if line.startswith("+") and not line.startswith("+++")]
    _, files = run(["git", "ls-files", "--cached", "--others", "--exclude-standard"])
    for name in files.splitlines():
        path = ROOT / name
        if path.is_file() and path.stat().st_size < 1_000_000:
            text = path.read_text(encoding="utf-8", errors="ignore")
            hits += [f"{name}: {line.strip()[:120]}" for line in text.splitlines() if is_secret(line)]
    hits += [f"(git history): {line.strip()[:120]}" for line in added if is_secret(line)]
    return "secret patterns (fallback: install gitleaks)", not hits, "\n".join(hits[:50])


def scan_npm():
    if not (ROOT / "pnpm-lock.yaml").exists():
        return None
    code, out = run(["pnpm", "audit", "--audit-level", "high"])
    return "pnpm audit (high+)", code == 0, out if code else ""


def scan_nuget():
    solutions = list((ROOT / "api").glob("*.slnx")) if (ROOT / "api").exists() else []
    if not solutions:
        return None
    code, out = run(["dotnet", "list", str(solutions[0]), "package", "--vulnerable", "--include-transitive"])
    vulnerable = code != 0 or "has the following vulnerable packages" in out
    return "dotnet vulnerable packages", not vulnerable, out if vulnerable else ""


def scan_tracked_env_files():
    _, out = run(["git", "ls-files"])
    bad = [f for f in out.splitlines()
           if re.search(r"(^|/)\.env($|\.(?!example$))|\.(pem|key|pfx|p12)$", f)]
    return "tracked secret files", not bad, "\n".join(bad)


def main():
    results = [r for r in (scan_tracked_env_files(), scan_secrets(), scan_npm(), scan_nuget()) if r]
    failed = 0
    for name, ok, output in results:
        if not ok:
            failed += 1
            print(f"✗ {name}\n{output}\n")
    passed = ", ".join(name for name, ok, _ in results if ok)
    print(f"{'FAIL' if failed else 'OK'}: {len(results) - failed}/{len(results)} scanners clean ({passed})")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
