# QA audit mutation evaluation (Issue #2987)

This experiment checks whether the existing tests notice when a condition of the QA evidence
auditor (`src/lib/qa-evidence.mjs`), the completion judge (`src/lib/qa-completion.mjs`) or the
CLI wiring (`src/cli/commands/run.mjs`) is switched off. It is a development-time self-evaluation
("Verify the Verifier"). Nothing here ships in the plugin or runs in the River Review runtime;
ADR-017 D1 keeps mutant generation out of the product.

The mutation score is a measure of test sensitivity. It is not evidence that the auditor meets the
[QA evidence contract](../../docs/development/qa-evidence-contract.md), and a hash in the result
detects tampering only, it proves nothing about who produced the result.
The evaluation and its results are summarised in
[docs/development/2987-qa-audit-evaluation.md](../../docs/development/2987-qa-audit-evaluation.md).

## Run

```bash
scripts/node22.sh node scripts/experiments/qa-audit-mutation-eval.mjs \
  --out "$TMPDIR/qa-audit-mutation/result.json"
```

| Option                 | Meaning                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `--out <file>`         | Result JSON. Required, and refused when it is inside the repository.                        |
| `--rev <rev>`          | Revision to evaluate. Default `origin/main`; run `git fetch` first.                         |
| `--mutations <file>`   | Mutation table. Default `qa-audit-mutations.json` next to the script.                       |
| `--only <ids>`         | Comma-separated mutation ids, for example `M1,M9`. An id not in the table is a usage error. |
| `--timeout-factor <n>` | Per-run timeout as a multiple of the measured baseline. Default 3.                          |
| `--no-full-recheck`    | Skip the whole-suite re-run of a surviving mutation (faster, partial).                      |

Exit codes: 0 `EVALUATED`, 3 `INCONCLUSIVE`, 2 usage or environment error. `EVALUATED` means
every mutation was measured; it says nothing about the results, so the exit code is 0 also when a
mutation survived. Read the result classes in the JSON.
A full run took about 47 minutes on an Apple Silicon laptop (2026-12-04); runs are sequential.

## What the script does

1. Resolves `--rev` to a 40-hex SHA and records whether it equals `origin/main`.
   Uncommitted changes in the working tree are **not** evaluated: only `git archive <rev>` is.
2. Creates one root temporary directory. Every extracted tree, `HOME`, `TMPDIR` and `XDG_*` of the
   child processes live under it. It is removed at the end, on SIGINT / SIGTERM and on errors.
3. Copies the converter's bundle inputs (the pinned layout in `BUNDLE_DEPS`, including ncc)
   into each archive to preserve module IDs derived from real paths. Refresh this list after
   dependency layout changes and verify the distribution check in the extracted tree.
   Other dependencies are linked entry by entry. Workspace links such as
   `@river-review/core-runner -> ../../runners/core` are recreated relative to the extracted tree,
   so a bare import loads the mutated copy, not the repository.
4. Checks the environment: both `process.version` and the `node` on `PATH` must be v22 (the CLI
   tests start `node` from `PATH`); the extracted tree must not be inside a git work tree; the
   installed `node_modules/.package-lock.json` is compared with the revision's `package-lock.json`
   (a mismatch is recorded, not fatal).
5. Selects the test files whose text mentions one of `testSelection.patterns` and runs them
   unmutated with the `npm test` flags (`--experimental-test-isolation=none --test`) plus
   `--test-reporter=tap`. If they do not all pass, the run is INCONCLUSIVE and no mutation runs.
6. For each mutation, extracts a fresh tree, replaces `before` with `after` and runs
   `node --check`. `before` must occur exactly once, otherwise the mutation is INVALID and the run
   ends INCONCLUSIVE.
7. Runs the witness input of the mutation (below) on the unmutated and the mutated code, then the
   selected tests, then classifies the result.

Child processes receive only `PATH`, locale, `TZ`, `USER`, `LOGNAME` and `SHELL` from the parent
environment; names matching `_API_KEY`, `TOKEN`, `SECRET`, `PASSWORD` or `CREDENTIAL` are never
passed. The script makes no network calls.

## Result classes

| Result                           | Meaning                                                                                                                                                                                              |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `killed`                         | Tests that passed unmutated now fail, and they fail again when the same selection is re-run. The failing names are recorded. `killedBy: full-suite` means only the whole-suite recheck caught it.    |
| `tautology`                      | Killed only by tests listed in `tautologyTests` (constant or copied-table comparisons). Not counted as detection. With an empty list nothing is judged tautological, so 0 is then not a measurement. |
| `killed-unconfirmed`             | The failures did not reproduce on the re-run. Not counted as detection.                                                                                                                              |
| `ERROR`                          | Non-zero exit without a failing test that passed unmutated (load error, crash). An IPC flake (`Unable to deserialize cloned data`) is re-run once before this.                                       |
| `TIMEOUT`                        | Longer than `timeout-factor` x the baseline; the process group is killed.                                                                                                                            |
| `INVALID`                        | `before` is not found exactly once, or the mutated file does not parse.                                                                                                                              |
| `survived-non-equivalent`        | No test failed, also in the whole-suite recheck, and the witness input shows a different output. A test gap.                                                                                         |
| `survived-equivalent-on-witness` | No test failed and the witness shows no difference, or the table declares the path on which the mutation cannot be observed. Equivalence is claimed only for that witness or that path.              |
| `survived-unclassified`          | No test failed and no witness measured the effect.                                                                                                                                                   |

A survived mutation is never reported as detected. INVALID, TIMEOUT, ERROR and INCONCLUSIVE runs are
left out of the denominator and counted separately.

## Witness and effect

A witness is a patch of `tests/fixtures/qa-evidence/base.json` (optionally on top of a case file and
a filesystem setup), judged on two entry points:

- `injected`: `evaluateQaEvidence` with the fixture's injected independence (`known`), trusted
  population and trusted sources. This is the path tests use to exercise conditions 1-7.
- `production`: `auditQaEvidence`, which forces independence `unknown`, an untrusted population
  and no trusted source.

The effect on each path is the first that applies:

| Effect              | What differs between the unmutated and the mutated judgement                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| `verdict-flip`      | The verified ACs, the projected verified count or the completion state                               |
| `acceptance-change` | `accepted` only; the verified ACs and the state stay the same                                        |
| `outcome-changed`   | The completion outcome, or the projection (including one that appears or disappears with 0 verified) |
| `reason-code-only`  | Only `rejectReasons`, `globalReasonCodes` or the reasonCodes of the criteria                         |
| `other-detail`      | Something else, such as an artifact state, while everything above stays the same                     |
| `none`              | Nothing                                                                                              |

Every effect after `verdict-flip` leaves what is verified unchanged. `W1` changes the CLI wiring
and has a declared effect instead of a measured one.
The `R*` mutations change the artifact reader, which reads only on macOS 11 or later; elsewhere every
artifact is unresolved and their witnesses show no difference.

## Known limits

- A kill is confirmed by running the same selection again in the same order. That catches a flaky
  failure, not an order dependence between tests.
- Most entries in `node_modules` remain linked: a test that writes under it writes into the repository's
  `node_modules`. Nothing blocks network access from the child processes. The `git` and `tar`
  calls (`spawnSync`) have no timeout.
- The whole-suite recheck of a surviving mutation has not run yet in a real evaluation, because no
  mutation has survived so far.

## Troubleshooting

- Baseline fails with git errors: the child `HOME` is empty, so a global git config is not read.
  The test helpers set `user.name` / `user.email` per repository; if a test needs more, it is a
  baseline problem to fix before evaluating, not a mutation result.
- `node-version` INCONCLUSIVE: start the script through `scripts/node22.sh` so that `PATH` points
  at Node 22 as well.

## Supplemental classifier experiment (#3150)

Use the same Node 22 installation, lockfile and table for both runs. From the branch root
with its base commit available, run the following in a trusted checkout:

```bash
set -eu
out=$(mktemp -d)
for rev in 7d7a7cda8630447fda688fc24228b814e102dac9 HEAD; do
  node scripts/experiments/qa-audit-mutation-eval.mjs --rev "$rev" \
    --mutations scripts/experiments/qa-completion-boundaries.json \
    --no-full-recheck --out "$out/$rev.json"
done
```

Check the reported test files, mutation table digest and unmutated baselines first.
The only additional selected file should be `tests/qa-completion-boundaries.test.mjs`.
C01–C10 exercise the classifier directly. A survivor without a witness stays unclassified.
The deliberately narrow selection cannot establish a gap in the full suite or CLI reachability.
Do not pool these runs with the default M9/W1 panel or use them for approval.
