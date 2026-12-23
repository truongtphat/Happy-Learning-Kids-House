"""Milestone cleanup of temporary, non-reusable files. Dry run by default; pass --apply to delete.

Removes only things that are safe to lose:
  - agent worktrees whose branch is merged into HEAD and that have no uncommitted changes
  - merged temporary branches: worktree-agent-*, tmp/*
  - build and test artifacts: coverage/, playwright-report/, test-results/, demo-results/, TestResults/, dev-dist/, *.log
Never touches: node_modules, .local, .env, source files, unmerged branches, dirty worktrees, docs,
or worktrees whose branch has no commits of its own (they may belong to a just-started agent).
Run it only when no sub-agents are running (milestone review).
"""
import shutil
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")  # Windows consoles default to cp1252

ROOT = Path(__file__).resolve().parents[4]
TEMP_BRANCH_PREFIXES = ("worktree-agent-", "tmp/")
AGENT_WORKTREES = ROOT / ".claude" / "worktrees"
ARTIFACT_DIRS = {"coverage", "playwright-report", "test-results", "demo-results", "TestResults", "dev-dist"}
SKIP_DIRS = {"node_modules", ".git", ".claude", ".local"}  # .local: the user's own files (browser profile, art sources)


def git(*args):
    result = subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf-8")
    return result.returncode, result.stdout.strip()


def remove_tree(path):
    # Windows: the extended-length prefix lifts the 260-character limit that deep node_modules paths exceed.
    target = "\\\\?\\" + str(path.resolve()) if sys.platform == "win32" else str(path)
    shutil.rmtree(target, ignore_errors=True)


def is_merged(ref):
    return git("merge-base", "--is-ancestor", ref, "HEAD")[0] == 0


def find_worktrees():
    _, out = git("worktree", "list", "--porcelain")
    worktrees, current = [], {}
    for line in out.splitlines() + [""]:
        if not line:
            if current:
                worktrees.append(current)
            current = {}
        elif line.startswith("worktree "):
            current["path"] = Path(line[9:])
        elif line.startswith("branch "):
            current["branch"] = line[7:].removeprefix("refs/heads/")
    return [w for w in worktrees if w["path"].resolve() != ROOT.resolve()]


def find_artifacts():
    found = []
    for path in ROOT.rglob("*"):
        if any(part in SKIP_DIRS for part in path.relative_to(ROOT).parts):
            continue
        if (path.is_dir() and path.name in ARTIFACT_DIRS) or (path.is_file() and path.suffix == ".log"):
            found.append(path)
    return [p for p in found if not any(parent in found for parent in p.parents)]


def main():
    apply = "--apply" in sys.argv
    actions, kept = [], []

    for worktree in find_worktrees():
        branch = worktree.get("branch", "(detached)")
        dirty = git("-C", str(worktree["path"]), "status", "--porcelain")[1] if worktree["path"].exists() else ""
        no_own_commits = git("rev-parse", branch)[1] == git("rev-parse", "HEAD")[1]
        if AGENT_WORKTREES not in worktree["path"].resolve().parents:
            kept.append(f"worktree {worktree['path'].name} ({branch}): not an agent worktree, remove it by hand")
        elif no_own_commits:
            kept.append(f"worktree {worktree['path'].name} ({branch}): no commits yet (agent may be running)")
        elif branch != "(detached)" and is_merged(branch) and not dirty:
            actions.append(("worktree", worktree["path"], branch))
        else:
            kept.append(f"worktree {worktree['path'].name} ({branch}): {'uncommitted changes' if dirty else 'not merged'}")

    # Never delete a branch that any worktree has checked out (it may belong to a running agent).
    worktree_branches = {w.get("branch") for w in find_worktrees()}
    _, branches = git("branch", "--format=%(refname:short)")
    for branch in branches.splitlines():
        if branch.startswith(TEMP_BRANCH_PREFIXES) and branch not in worktree_branches:
            if is_merged(branch):
                actions.append(("branch", None, branch))
            else:
                kept.append(f"branch {branch}: not merged")

    for path in find_artifacts():
        actions.append(("artifact", path, None))

    for kind, path, branch in actions:
        label = branch if kind == "branch" else path.relative_to(ROOT).as_posix() if kind == "artifact" else f"{path.name} ({branch})"
        print(f"{'removed' if apply else 'would remove'} {kind}: {label}")
        if not apply:
            continue
        if kind == "worktree":
            if git("worktree", "remove", str(path))[0] != 0:
                remove_tree(path)
                git("worktree", "prune")
            git("branch", "-d", branch)
        elif kind == "branch":
            git("branch", "-d", branch)
        elif path.is_dir():
            remove_tree(path)
        else:
            path.unlink()
    if apply:
        git("worktree", "prune")
        registered = {w["path"].resolve() for w in find_worktrees()}
        worktree_root = AGENT_WORKTREES
        for leftover in worktree_root.glob("agent-*") if worktree_root.exists() else []:
            if leftover.resolve() not in registered:
                remove_tree(leftover)
                print(f"{'removed' if not leftover.exists() else 'FAILED to remove'} leftover folder: {leftover.name}")
    for line in kept:
        print(f"kept {line}")
    mode = "applied" if apply else "dry run (use --apply to delete)"
    print(f"{mode}: {len(actions)} item(s) to clean, {len(kept)} kept")


if __name__ == "__main__":
    main()
