# Repeated verification: run 3 (more cases, blind judging)

Follow-up to the 2026-12-14 run (`results/2026-12-14/`), approved with a
2,000,000-token cap (Refs #3013). Questions: do cumulative detections grow
from prefix 1 to 3 to 5, and does repetition help only for defects with a
middling per-pass detection rate?

Fixed before the run (this commit):

- Cases: `cases.json` now has 9 cases, 5 with a known defect (C1, C2, C3, C5,
  C6; C6 has two defects) and 4 without (C4, C7, C8, C9). C5–C9 are new. A
  clean case is a small commit whose files no later commit on `main`
  touched; that is no known defect, not proven absence. Every defect's
  location is in its bundle (`bundleReachesOracle`).
- #2701 cases are not used: the #2701 preflight ships only an empty template
  (`scripts/experiments/incident-review-smoke-template.json`) and no
  independently checked case exists in the repository.
- Review passes: the same `run.mjs`, prompt, bundle rule, model and
  `claude -p` path as the 2026-12-14 run. The 60 passes of C1–C4 from that
  run are reused as is; only C5–C9 are run now (5 cases × 3 trials × 5
  passes = 75 passes).
- Judging (`judge.mjs`), two roles per case, both `claude -p` with no tools:
  a judge that never sees the oracle rules every distinct finding valid,
  invalid or uncertain from the bundle; a matcher that sees the oracle but
  not the bundle, pass, trial or verdicts maps each finding to at most one
  defect ID. Findings are deduplicated and shown in hash order, so neither
  role can tell which pass or prefix a finding came from.
- Labels: a finding matched to a defect counts for recall; an unmatched
  finding the judge rules invalid is a false positive; an unmatched valid or
  uncertain finding is reported but not counted either way.
- Budget: one counter for the new review passes and all judge calls,
  within 2,000,000 tokens, with the same launch rule as before (spent plus
  the largest call so far). Calibration: stop if the first new pass uses
  more than 30,000 tokens.

Estimate, from the 2026-12-14 per-pass tokens (about 2.3k plus 0.44 token per
bundle character): C5 14k, C6 11k, C7 4k, C8 6k, C9 4k per pass, so 75 passes
come to about 0.58M. Judging 9 cases with their bundles and findings plus 5
matcher calls comes to about 0.16M. Total about 0.74M, within the cap.

Not covered: the same limits as the 2026-12-14 design (code outside the
bundle, tests, large diffs, multi-step exploration), a different model, and
the product `river` CLI path. The judge is a model, not a human; its verdicts
are not ground truth.

```bash
node scripts/experiments/repeated-verification/run.mjs <outDir> [maxPasses]
node scripts/experiments/repeated-verification/judge.mjs <outDir>
node scripts/experiments/repeated-verification/aggregate.mjs <outDir> <outDir>/labels.json
```
