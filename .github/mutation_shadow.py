"""Run from repository root. Only the listed synthetic suite enters each sandbox."""
import json
import os
import re
import resource
import sys
import subprocess
import tempfile
import time
from pathlib import Path

FILES = ['tests/self-dismissal-shadow-eval.test.mjs', 'src/lib/self-dismissal-shadow-eval.mjs', 'src/lib/reviewer-independence.mjs']
COMMAND = ['node', '--test', '--test-reporter=tap', 'tests/self-dismissal-shadow-eval.test.mjs']
MUTATIONS = [
    ('zero', 'ref.lineStart > 0', 'ref.lineStart >= 0'),
    ('fraction', 'Number.isSafeInteger(ref.lineStart)', 'Number.isFinite(ref.lineStart)'),
    ('unsafe', 'Number.isSafeInteger(ref.lineStart)', 'Number.isInteger(ref.lineStart)'),
    ('one', 'ref.lineStart > 0', 'ref.lineStart > 1'),
    ('path', 'nonEmptyString(ref.path)', 'true'),
]


def trial(files):
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        for name, data in files.items():
            target = root / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(data, encoding="utf-8")
        env = {"PATH": os.environ["PATH"], "HOME": directory,
               "PYTHONPATH": str(root / "src")}
        try:
            result = subprocess.run(COMMAND, cwd=root, env=env, timeout=20,
                                    capture_output=True, text=True)
        except subprocess.TimeoutExpired:
            return "timeout"
        log = result.stdout + result.stderr
        if COMMAND[0] == "node":
            counts = {key: int(value) for key, value in re.findall(
                r"^# (tests|pass|fail|skipped|cancelled|todo) (\d+)$", log, re.M)}
            total = counts.get("tests", 0)
            failed = counts.get("fail", -1)
            if total < 8 or counts.get("pass", -1) + failed != total:
                return "error"
            clean = failed == 0
            assertion = failed > 0 and log.count("code: 'ERR_ASSERTION'") == failed
        else:
            if not re.search(r"^Ran [1-9]\d* tests? in ", log, re.M):
                return "error"
            clean = log.rstrip().endswith("OK")
            match = re.search(r"FAILED \(failures=(\d+)\)\s*$", log)
            assertion = match and int(match[1]) == len(re.findall(
                r"^AssertionError(?:$|:)", log, re.M))
        if result.returncode == 0 and clean:
            return "passed"
        if result.returncode == 1 and assertion:
            return "assertion"
        return "error"


def main():
    start = time.monotonic()
    files = {name: Path(name).read_text(encoding="utf-8") for name in FILES}
    source = files[FILES[1]]
    baseline = trial(files)
    baseline_time = time.monotonic() - start
    rows = []
    for label, old, new in MUTATIONS:
        tick = time.monotonic()
        if baseline != "passed":
            status = "blocked"
        elif source.count(old) != 1 or old == new:
            status = "drift"
        else:
            outcome = trial({**files, FILES[1]: source.replace(old, new)})
            status = {"assertion": "killed", "passed": "survived"}.get(outcome, outcome)
        rows.append(dict(id=label, status=status, seconds=round(time.monotonic()-tick, 4)))
    usage = resource.getrusage(resource.RUSAGE_CHILDREN)
    runtime = (subprocess.check_output(["node", "--version"], text=True).strip()
               if COMMAND[0] == "node" else sys.version.split()[0])
    report = dict(runtime=runtime, sha=os.getenv("GITHUB_SHA"), baseline=baseline,
                  baseline_s=round(baseline_time, 4), wall_s=round(time.monotonic()-start, 4),
                  child_cpu_s=round(usage.ru_utime + usage.ru_stime, 4), mutations=rows)
    print(json.dumps(report))
    if os.getenv("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as summary:
            print("### Mutation shadow\n\n```json", json.dumps(report, indent=2), "```",
                  sep="\n", file=summary)
    if any(row["status"] not in {"killed", "survived"} for row in rows):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
