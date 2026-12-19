# PR replay preflight (#3061)

Offline only, run in this directory with Node 22 and a trusted DAT checkout (Python 3.12 with DAT CI dependencies).

```sh
node --test replay-check.test.mjs
DAT_ROOT=/absolute/path/to/dynamic-agent-topology bash replay-dat-smoke.sh
```

Expected synthetic output: six attempts, 18 tokens, 60 micro-units, zero recall deltas and B3 aggregation loss of a. The smoke test rekeys the fixture before measuring. A1 is a reference to the first A3 pass.

## Evidence boundaries

- review-sources.json is evaluator-only inventory from PR metadata and review events. unavailableAt is a failed Copilot request. None of the reported bases, final heads or timestamps establish the reviewed revision. C9 is an ancestor of the PR head (two commits behind). Keep all cases unknown until the review event, exact revisions, specification, evidence visibility and independent adjudication are verified. Never distribute this inventory or cases.json to reviewers.
- snapshotId validates shape only. applyPackets accepts trusted local Git history and four patch buffers in canonical order. It checks the unique merge base and resulting trees with a disposable index. Use an isolated clone because Git writes objects. Equivalence of trees does not prove route origin, equal visible context or absence of leaked answers in patch text. Independently inspect those before use. The manual test patch is synthetic, not proof of a real route.
- toRows takes six ordered slots, A3 then B3 (rotate the three B routes left by repeat minus one). Supply verified receipts and independently matched DAT rows only. Missing slots have attempt zero. Retries require separate accounting and are rejected here. DAT validates RunEvaluation and computes metrics. Never infer a clean oracle from unknown status.
- No live runs, approval changes or production wiring. Stop on missing provenance, leaked answers or ambiguous labels. Resume only with corrected evidence and a fresh check.
