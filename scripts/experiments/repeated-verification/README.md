# Repeated verification comparison (A/B/C)

Compares the cumulative findings of the first 1, 3 and 5 passes of the same
review instruction on the same snapshot (Refs #3013). Approved scope: 4 cases
(3 with a known defect, 1 clean) × 3 trials × 5 passes = 60 reviews, run with
the local `claude -p` (subscription), one fresh process per pass, without
`ANTHROPIC_API_KEY`.

Fixed before the run (this commit):

- Cases and oracle: `cases.json`. The oracle is not shown to reviewers; each
  reviewer runs in a detached checkout of the case commit, which does not
  contain this directory.
- Instruction: `prompt-template.md`; its SHA-256 is recorded on every pass.
- Order: trial 1 of C1→C4 (passes 1–5 each), then trial 2, then trial 3.
- Stop rule: a pass is launched only while spent tokens plus the largest
  single-pass tokens so far stays within 2,000,000, and elapsed time plus the
  largest single-pass time stays within 3 hours. Tokens are input + cache
  creation + cache read + output. Passes not launched are recorded as missing;
  the limits are not raised afterwards.
- Evaluation: `aggregate.mjs` builds one ledger per case and trial with
  `evaluateRepeatedReview` and scores prefixes 1/3/5 with
  `evaluateOraclePrefixes`. A finding is labeled to an oracle ID only when it
  states the oracle's mechanism; a finding judged wrong is `false-positive`;
  any other finding stays `unjudged`. A failed or unparseable pass is an
  excluded pass, not an empty review.

Known limits: the labeler knows the oracle and is not blind to which pass a
finding came from (the prefix conditions share the same passes, so labels do
not differ by condition). The clean case has no known defect, which is not
proof of absence. Four cases cannot support a statistical conclusion.

```bash
node scripts/experiments/repeated-verification/run.mjs <snapshotsDir> <outDir>
node scripts/experiments/repeated-verification/aggregate.mjs <outDir> <labels.json>
```
