# Reviewer receipts for calibration

Use this optional offline check with the [calibration archive](./calibration-audit.md) for C4, C6 and C7 only. Existing transcriptions have no host receipts. Pass an empty list for them. Never sign them retrospectively.

1. Before collection, pin the Ed25519 public KeyObject, a fresh exercise ID, packetPin and roster mapping one and two to distinct authenticated subject IDs outside the archive. Use lowercase opaque IDs matching `^[a-z0-9][a-z0-9_-]{0,95}$`. Pin inventoryDigest as the lowercase SHA-256 hex digest of the raw review-sources.json bytes and use it when signing. Keep the private key exclusively on the issuing host.
2. The trusted host must authenticate the subject, enforce separate sessions for all six ballots, withhold peer votes and answers, and capture each original vote before disclosure. Issue once per slot. Keep an external issuance log and reject reused exercise IDs.
3. For each vote, record caseId, reviewer, subject, session, isolated (true), peerVisible (false) and answerVisible (false). Sign the exact bytes from `receiptPayload(exercise, inventoryDigest, caseId, packetDigest, vote, receipt)` using Ed25519. Append the lowercase hex signature as `signature`. Retain receipts separately with restricted access. Never commit live receipts or identifiers.
4. Pin the archived bytes independently (SHA-256 hex). Call `auditReviewers(bytes, { pin, packetPin, exercise, hostKey, roster }, receipts)` with a Buffer and a JSON-decoded array. Invalid evidence throws. Missing receipts yield unknown. Only all six verified slots yield complete. Eligibility stays zero even for complete evidence.

The verifier relies on the host for authentication, alias prevention, session isolation and freshness. It cannot detect off-host collaboration or a dishonest issuer. No issuer or identity provider is bundled. Evidence completeness makes no claim about ballot agreement or correctness.

Run `node --test tests/reviewer-receipts.test.mjs` from the repository root with synthetic keys and votes.
