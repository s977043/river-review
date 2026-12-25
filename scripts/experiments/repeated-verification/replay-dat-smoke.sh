#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PYTHONPATH="${DAT_ROOT:?Set DAT_ROOT to the absolute path of a trusted DAT checkout}/scripts"
python3.12 -B -c 'import json; from test_review_pairs import fixture; print(json.dumps(fixture()))' |
  node replay-dat-smoke.mjs |
  python3.12 -B -c '
import json,sys
from review_pairs import measure
r = measure(json.load(sys.stdin), {"a"}, {"a"}, {"A1":["a"], "A3":["a"], "B3":[]})
if (len(r["attempts"]),r["tokens"],r["costMicros"],r["B3"]["aggregationLoss"],
    [p["recall_delta"] for p in r["pairs"]]) != (6,18,60,["a"],[0,0]):
    raise SystemExit("unexpected DAT measurement")
print(json.dumps(r))
'

python3.12 -B - <<'PY'
import json
import subprocess

from review_pairs import measure
from test_review_pairs import fixture

oracle = {"a", "b", "c"}
for case in ("gain", "swap", "common-miss", "duplicate"):
    rows = fixture()
    if case == "duplicate":
        rows["B3"][0]["executionRef"] = rows["A3"][0]["executionRef"]
    elif case != "common-miss":
        rows["A3"][1]["matches"] = ["b"]
        rows["B3"][2]["matches"] = ["c"]
        if case == "gain":
            rows["B3"][1]["matches"] = ["b"]

    result = subprocess.run(
        ["node", "replay-dat-smoke.mjs"], input=json.dumps(rows),
        capture_output=True, text=True, timeout=30,
    )
    if case == "duplicate":
        if result.returncode == 0 or "invalid execution reference" not in result.stderr:
            raise SystemExit("expected RR to reject duplicate executionRef")
        continue
    result.check_returncode()
    report = measure(json.loads(result.stdout), oracle, {"b"}, {})
    repeat, route = report["pairs"]
    expected = {
        "gain": (["b"], ["c"], [], [], 1/3, 1/3),
        "swap": (["b"], ["c"], ["b"], ["b"], 1/3, 0),
        "common-miss": ([], [], [], ["b"], 0, 0),
    }[case]
    actual = (repeat["gained"], route["gained"], route["lost_critical"],
              route["missed_critical"], repeat["recall_delta"], route["recall_delta"])
    if actual != expected or (case == "common-miss" and repeat["missed_critical"] != ["b"]):
        raise SystemExit(f"{case}: unexpected pairs {report['pairs']}")
PY
