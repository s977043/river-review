# Holdout reservation v1 (#3061, DAT #370)

Evaluator only. Keep all JSON files outside the repository, reviewer packets and logs. Run from the repository root with Node 22 and authenticated read-only GitHub CLI access.

```sh
tool=scripts/experiments/repeated-verification/reserve-cases.mjs
node --test tests/reserve-cases.test.mjs
node "$tool" collect "$PRIVATE_DIR/new-draw.json"
node "$tool" verify "$PRIVATE_DIR/new-draw.json" "$TRUSTED_SHA256"
```

Use a private, existing directory. Record the printed SHA-256 separately before inspecting cases. Verify the original bytes against that independent pin. Recollection draws a new sample. Never redraw to improve results. For offline acquisition use `node "$tool" freeze "$PRIVATE_DIR/new-draw.json" "$PRIVATE_DIR/pool.json"` with an array of 40 records containing only numeric pr, head and merge commit SHAs, and mergedAt in UTC. Verify the input source separately. Verification replays the recorded draw and checks integrity, not historical authenticity.

The fixed search covers October 15 through 21, 2026 UTC and excludes two automated authors. The first 16 distinct revisions in seeded hash order are reserved. C1 through C9 remain calibration only. The full pool is exposed to the custodian, so keep it out of tuning. Publication of a PR does not guarantee the case was unseen. This sample does not guarantee balanced labels or representative coverage.

No case is admitted by this tool. Before a separate admission decision, check prior exposure, exact event revisions, contemporary specification, independent route provenance, contextual leakage, and root cause separation across all splits. Require independent judgments of both defect status and human review requirements. Keep missing, ambiguous and disputed evidence unknown. Do not pass reservations to DAT as scored rows or to shadow evaluation as labels. No model execution, permission or merge follows from verification.
