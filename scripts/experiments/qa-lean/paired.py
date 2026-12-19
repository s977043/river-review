"""Manual DAT shadow comparison. Run with a trusted pinned DAT scripts directory on PYTHONPATH."""
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter_ns
import json
import re
import shutil
import subprocess

from compare_paired_blocks import EVALUATION_SCHEMA, compare, schema_validator

ROOT = Path(__file__).resolve().parents[3]
MODULE = Path("src/lib/qa-completion.mjs")
SHADOW = Path("scripts/experiments/qa-lean")
TEST = Path("tests/qa-completion.test.mjs")
SPEC = {"metadata": {"name": "EXP-RR3123"}, "spec": {
    "conditions": [{"id": "A"}, {"id": "B"}],
    "controls": {"sameRuntime": True, "sameModel": True, "sameEffort": True}}}
# Single edits in a disposable copy. A = existing suite, B = suite plus Lean.
EDITS = {
    "clean": None,
    "constant": ("return table;", "return 'UNVERIFIED';"),
    "ignore-unreadable": ("['missing', 'unreadable']", "['missing']"),
    "human-blocked": ("if (validation?.state ===", "if (!blockedBy?.length && validation?.state ==="),
    "block-missing": ("if (Array.isArray(blockedBy) && blockedBy.length > 0)",
                      "if (blockedBy?.length && !evidence.some(e => e.state === 'missing'))"),
    "same-state": ("outcome: 'evidence-absent', ...none", "outcome: 'evidence-rejected', ...none"),
}


def execute(tmp, extra):
    start = perf_counter_ns()
    def run(*args):
        return subprocess.run(["node", *args], cwd=tmp, timeout=60,
                              capture_output=True, text=True)
    result = run("--test", "--test-reporter=tap", TEST)
    stats = dict(re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", result.stdout, re.M))
    if (stats.get("tests") != "99" or any(stats.get(k) != "0" for k in ("cancelled", "skipped", "todo"))
            or int(stats["pass"]) + int(stats["fail"]) != 99
            or result.returncode != int(int(stats["fail"]) > 0)):
        raise RuntimeError(result.stdout[-1200:] + result.stderr[-500:])
    detected = result.returncode == 1
    if extra:
        shadow = run(SHADOW / "shadow.mjs")
        if shadow.returncode == 0:
            report = json.loads(shadow.stdout)
            if report.get("priorityChecks") != 48 or report.get("matched") != 124 or report.get("upstreamChecks") != 1:
                raise RuntimeError(report)
        elif shadow.returncode == 1 and "AssertionError [ERR_ASSERTION]: RR_MISMATCH:" in shadow.stderr:
            detected = True
        else:
            raise RuntimeError(shadow.stderr[-1200:])
    return detected, (perf_counter_ns() - start) // 1_000_000


def main():
    validator = schema_validator(EVALUATION_SCHEMA)
    version = subprocess.check_output(["node", "-v"], text=True).strip()
    runs = []
    with TemporaryDirectory() as folder:
        tmp = Path(folder)
        for path in ("src", "schemas", "flows", "tests/helpers", "tests/fixtures/qa-evidence", SHADOW):
            shutil.copytree(ROOT / path, tmp / path)
        (tmp / "node_modules").symlink_to(ROOT / "node_modules", target_is_directory=True)
        shutil.copyfile(ROOT / TEST, tmp / TEST)
        source = (ROOT / MODULE).read_text()
        for index, (block, edit) in enumerate(EDITS.items()):
            if edit and source.count(edit[0]) != 1:
                raise ValueError(block)
            (tmp / MODULE).write_text(source.replace(*edit) if edit else source)
            for arm in ("AB" if index % 2 == 0 else "BA"):
                hit, elapsed = execute(tmp, arm == "B")
                if block == "clean" and hit:
                    raise RuntimeError("clean control failed")
                correct = hit == (edit is not None)
                row = dict(apiVersion="dat/v1alpha1", kind="RunEvaluation",
                    metadata=dict(runId=f"{block}-{arm}", experiment="EXP-RR3123",
                                  scenario="qa-shadow", condition=arm, blockId=block),
                    executionContext=dict(runtime=version, model="none", effort="none"),
                    outcome=dict(taskSuccess=correct, regressionDetected=hit,
                                 acceptanceCriteriaPassed=int(correct), acceptanceCriteriaTotal=1),
                    collaboration=dict(topologyAdherence=None, boundaryViolations=0,
                                       handoffFailures=0, humanInterventions=0),
                    evidence=dict(requiredGates=1, passedGates=1, completeness=1),
                    efficiency=dict(agentInvocations=0, coordinationTransitions=0, wallClockMs=elapsed),
                    verdict="pass" if correct else "fail")
                validator.validate(row)
                runs.append(row)
    report = compare(runs, SPEC, "A", "B", {})
    if report["pairedBlockCount"] != len(EDITS):
        raise RuntimeError(report)
    print(json.dumps({"runs": runs, "comparison": report}))


if __name__ == "__main__":
    main()
