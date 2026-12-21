# Host issuance for calibration

Node 22.13+ with node:sqlite. This module is for the trusted host only. See [receipt verification](./reviewer-receipts.md) for the trust assumptions. Do not expose the issuer or its configuration to reviewers.

Before collection, allocate a globally fresh exercise ID and an absolute path in a host-only directory. Keep a separate record of that allocation. Supply openIssuer with path, exercise, Ed25519 privateKey and independently pinned public hostKey (KeyObjects), inventoryDigest, packetPin, packets (C4, C6 and C7 mapped to patch digests), roster and readSealedSession. Use initialize=true once for a new exercise. On restart omit initialize and use the original ledger. Missing or inconsistent records require operator investigation. Never reinitialize a lost ledger for the same exercise.

Call issue(handle) inside the host. The synchronous readSealedSession adapter must look up a host-owned immutable session by opaque handle and return its JSON text. It must derive subject and session from authenticated execution, capture the original vote before disclosure and enforce isolation. Never forward reviewer JSON as a session record. Required fields are exercise, inventoryDigest, caseId, packetDigest, subject, session, authenticated, sealed, isolated, peerVisible, answerVisible and vote (the calibration ballot including reviewer). No retroactive issuance for transcriptions.

The host stores the signed receipt before returning it. A retry after a lost response fails closed. Recover the committed receipt from issued.evidence under operator control and verify it against the original vote. Always call close() in a finally block. The ledger contains pseudonymous identifiers. Protect it and its backups separately from ballots and keys.

This adapter contract assumes a trusted host and filesystem. It supplies no identity provider, session sandbox, alias detection or rollback protection. A complete set still has zero evaluation eligibility.

Run `node --test tests/receipt-issuer.test.mjs` for the synthetic end-to-end example.

The v1 archive always carries the legacy provenance value `transcribed-agent-exercise`, including when reconstructed from sealed votes. That field cannot establish host provenance. Check `auditReviewers` against the pinned inputs and separately retained receipts. Only `hostEvidence: complete` indicates all six host signatures verified. This does not authorize signing old transcriptions.
