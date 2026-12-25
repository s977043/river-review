# Calibration audit (#3061)

Evaluator only. Keep transcripts, packets, pins and archives outside Git. This v1 format records transcribed agent exercises for C4, C6 and C7. It cannot certify a reviewer, historical event or ground truth. Even unanimous votes remain unknown and excluded from the evaluation denominator. Never send these files to a reviewer or use them to populate a holdout.

Use the same checkout and review-sources.json for verification. The input is an array of three objects containing caseId, packetDigest (lowercase SHA-256 of the exact patch bytes) and ballots. Keep zero to two ballots per case. Each ballot has reviewer (one or two), defect and humanRequired (boolean or null), rationale (nonblank), and evidenceIds (array). Positive votes require equal nonempty sets for agreement. See tests/calibration-audit.test.mjs for synthetic examples.

The custodian must derive PACKET_PIN independently from the original patch files. Hash the UTF-8 string composed of C4, C6 and C7 in that order, each followed by a colon and the corresponding packetDigest, separated by LF without a trailing newline. Do not derive the trusted value from an incoming ballot. Preserve the printed archive SHA-256 separately in a trusted record. Replacing both the archive and its trusted pins is outside this check.

```sh
tool=scripts/experiments/repeated-verification/calibration-audit.mjs
node --test tests/calibration-audit.test.mjs
node "$tool" save "$ARCHIVE" "$TRANSCRIPT" "$PACKET_PIN"
node "$tool" verify "$ARCHIVE" "$ARCHIVE_PIN" "$PACKET_PIN"
```

Save creates a new file exclusively. Verify rejects byte changes, invalid UTF-8, packet swaps and inconsistent derived fields. An interrupted write is not a verified archive. Retain the original records and use a new path on retry.
