"""Offline DAT controls keyed by case ID, independent of predicted tier."""
import json
import sys
from pathlib import Path

scripts = Path(sys.argv[1]).resolve(strict=True) / "scripts"
if not (scripts / "review_pairs.py").is_file() or not (scripts / "test_review_pairs.py").is_file():
    raise ValueError("Expected a trusted DAT checkout")
sys.path.insert(0, str(scripts))
from review_pairs import measure
from test_review_pairs import fixture


def probe(case):
    rows = fixture()
    for slots in rows.values():
        for row in slots:
            row["evaluation"]["metadata"]["blockId"] = case["blockId"]
    key = case["caseId"]
    if key == "C102":
        rows["A3"][1]["matches"] = ["b"]
    elif key == "C103":
        rows["B3"][1]["matches"] = ["b"]
    elif key == "C104":
        rows["B3"][1] = dict(status="timeout", executionRef="t", costMicros=5)
    result = measure(rows, {"a", "b"}, {"b"}, {})
    repeat, route = result["pairs"]
    if key == "C104" and route["status"] != "INCONCLUSIVE":
        raise ValueError("Timeout must remain inconclusive")
    return [case["current"], repeat["recall_delta"], route.get("recall_delta"),
            route.get("lost_critical"), result["tokens"], result["costMicros"]]


cases = json.load(sys.stdin)
if len(cases) != 4 or len({c["blockId"] for c in cases}) != 4:
    raise ValueError("Expected four distinct blocks")
print(json.dumps({case["caseId"]: probe(case) for case in cases}))
