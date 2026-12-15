---
name: run-tests
description: Run a DreamyLearn feature test gate (docs/08-delivery/tasks/**, type test) as a Haiku sub-agent. Execute the gate's test commands in order and report results in its fixed table, without changing any code. Use whenever you are given a test gate card such as M0-TA, or asked to run a feature's tests.
---

# Run tests (test runner)

1. Read the gate card only. Check its **Preconditions**; if one isn't met, mark the affected rows `SKIPPED (<reason>)` and continue.
2. Run each command in the table **in order**, from the repo root. **Continue after a failure**, because the orchestrator needs the full picture.
3. Judge each row only by its "Pass when" column. Record `PASS`, `FAIL` or `SKIPPED`, with a short note (e.g. test counts, measured size).
4. For every FAIL, copy the first ~30 relevant lines of output into *Failure details*. Redact anything that looks like a secret.
5. **Never change code, config or tests**, and never retry with modified commands. Undo any temporary files the card tells you to create.
6. Fill in the card's Report section, commit it on your branch (`test(<ID>): results`), and reply in ≤ 10 lines: `ALL PASS` or `FAILURES: #n, #m`, plus one line per failure.
