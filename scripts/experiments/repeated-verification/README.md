# Repeated verification comparison (A/B/C)

Compares the cumulative findings of the first 1, 3 and 5 passes of the same
review instruction on the same snapshot (Refs #3013). Approved scope: 4 cases
(3 with a known defect, 1 clean) × 3 trials × 5 passes = 60 reviews, run with
the local `claude -p` (subscription), one fresh process per pass, without
`ANTHROPIC_API_KEY`, within 2,000,000 tokens and 3 hours.

This is the second design. The first design (reviewers exploring the checkout
with tools) used about 340k tokens per pass and was stopped after 3 passes;
its results are not used for the comparison.

Fixed before the run (this commit):

- Cases and oracle: `cases.json`. The oracle is not shown to reviewers.
- Material: `bundles/<caseId>.txt`, built by `build-bundles.mjs` with one rule
  for every case: `git show -W HEAD` limited to `src/` and `scripts/`, plus
  `git grep -n -w -C 2` call sites of each exported function declared in that
  diff. `cases.json` records whether the bundle contains the oracle location
  (`bundleReachesOracle`); a case whose bundle does not is reported as
  undetectable, not as a miss.
- Instruction: `prompt-template.md` with the bundle inlined; its SHA-256 is
  recorded on every pass. Each pass is a single turn with no tools
  (`--tools ""`), customizations off (`--safe-mode`, `--strict-mcp-config`),
  a short `--system-prompt`, and an empty working directory.
- Order: trial 1 of C1→C4 (passes 1–5 each), then trial 2, then trial 3.
- Stop rules: stop if the first pass uses more than 30,000 tokens; launch a
  pass only while spent tokens plus the largest single-pass tokens so far
  stays within 2,000,000, and elapsed time plus the largest single-pass time
  stays within 3 hours. Tokens are input + cache creation + cache read +
  output. Passes not launched are recorded as missing; the limits are not
  raised afterwards.
- Evaluation: `aggregate.mjs` builds one ledger per case and trial with
  `evaluateRepeatedReview` and scores prefixes 1/3/5 with
  `evaluateOraclePrefixes`. A finding is labeled to an oracle ID only when it
  states the oracle's mechanism; a finding judged wrong is `false-positive`;
  any other finding stays `unjudged`. A failed or unparseable pass is an
  excluded pass, not an empty review.

Not covered by this design: defects that need code outside the bundle
(callers of non-exported functions, configuration, other modules), defects
visible only through tests, diffs whose bundle exceeds the per-pass budget,
and defects that need multi-step exploration. The labeler knows the oracle.
The clean case has no known defect, which is not proof of absence. Four cases
cannot support a statistical conclusion.

```bash
node scripts/experiments/repeated-verification/build-bundles.mjs <snapshotsDir>
node scripts/experiments/repeated-verification/run.mjs <outDir> [maxPasses]
node scripts/experiments/repeated-verification/aggregate.mjs <outDir> <labels.json>
```
