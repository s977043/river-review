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
SPEC = {"metadata": {"name": "EXP-RR3123-R2"}, "spec": {
    "conditions": [{"id": "A"}, {"id": "B"}],
    "controls": {"sameRuntime": True, "sameModel": True, "sameEffort": True}}}
# Single edits in a disposable copy. A = existing suite, B = suite plus Lean.
EDITS = {
    "clean": None,
    "failure-quorum": ("if (confirmedFailures.length > 0)", "if (confirmedFailures.length > 1)"),
    "unknown-quorum": ("else if (unconfirmed.length > 0)", "else if (unconfirmed.length > 1)"),
    "mixed-majority": ("unconfirmed.length > 0 ? 'mixed'", "unconfirmed.length > confirmedFailures.length ? 'mixed'"),
    "first-reason": ("criterion.reasonCodes.every", "criterion.reasonCodes.slice(0, 1).every"),
    "single-failure": ("failureOnly ? confirmedFailures", "failureOnly && !confirmedFailures.length ? confirmedFailures"),
    "human-missing": ("if (validation?.state ===", "if (!evidence.some(e => e.state === 'missing') && validation?.state ==="),
    "block-table": ("if (Array.isArray(blockedBy) && blockedBy.length > 0)", "if (table === 'INCOMPLETE' && blockedBy?.length)"),
    "first-evidence": ("evidence.some((e) => UNCHECKED", "evidence.slice(0, 1).some((e) => UNCHECKED"),
}


def execute(tmp, extra):
    start = perf_counter_ns()
    def run(*args):
        return subprocess.run(["node", *args], cwd=tmp, timeout=60,
                              capture_output=True, text=True)
    result = run("--test", "--test-reporter=tap", TEST)
    stats = dict(re.findall(r"^# (tests|pass|fail|cancelled|skipped|todo) (\d+)$", result.stdout, re.M))
    if (stats.get("tests") != "103" or any(stats.get(k) != "0" for k in ("cancelled", "skipped", "todo"))
            or int(stats["pass"]) + int(stats["fail"]) != 103
            or result.returncode != int(int(stats["fail"]) > 0)):
        raise RuntimeError(result.stdout[-1200:] + result.stderr[-500:])
    suite = result.returncode == 1
    mismatch = None
    rejection = False
    if extra:
        shadow = run(SHADOW / "shadow.mjs")
        if shadow.returncode == 0:
            report = json.loads(shadow.stdout)
            if report.get("priorityChecks") != 48 or report.get("matched") != 124 or report.get("upstreamChecks") != 1:
                raise RuntimeError(report)
        elif shadow.returncode == 1 and "AssertionError [ERR_ASSERTION]: RR_MISMATCH:" in shadow.stderr:
            mismatch = shadow.stderr.split("AssertionError [ERR_ASSERTION]: RR_MISMATCH:", 1)[1].splitlines()[0]
        elif (shadow.returncode == 1 and suite
              and "Error: completion-assessment failed validation:" in shadow.stderr
              and "#/allOf/10/then/properties/state/enum" in shadow.stderr):
            # The existing suite already rejected this mutant. No Lean credit.
            rejection = True
        else:
            raise RuntimeError(shadow.stderr[-1200:])
    return suite, mismatch, rejection, (perf_counter_ns() - start) // 1_000_000


def main():
    validator = schema_validator(EVALUATION_SCHEMA)
    version = subprocess.check_output(["node", "-v"], text=True).strip()
    runs = []
    observations = {}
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
            pair = observations[block] = {}
            for arm in ("AB" if index % 2 == 0 else "BA"):
                suite, mismatch, rejection, elapsed = execute(tmp, arm == "B")
                pair[arm] = dict(suiteDetected=suite, shadowMismatch=mismatch,
                                 schemaRejected=rejection if arm == "B" else None)
                hit = suite or mismatch is not None
                if block == "clean" and hit:
                    raise RuntimeError("clean control failed")
                correct = hit == (edit is not None)
                row = dict(apiVersion="dat/v1alpha1", kind="RunEvaluation",
                    metadata=dict(runId=f"{block}-{arm}", experiment="EXP-RR3123-R2",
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
            if pair["A"]["suiteDetected"] != pair["B"]["suiteDetected"]:
                raise RuntimeError(f"unstable suite: {block}")
    report = compare(runs, SPEC, "A", "B", {})
    if report["pairedBlockCount"] != len(EDITS):
        raise RuntimeError(report)
    print(json.dumps({"observations": observations, "runs": runs, "comparison": report}))


if __name__ == "__main__":
    main()
