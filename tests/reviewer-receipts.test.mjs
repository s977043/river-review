import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { encode } from '../scripts/experiments/repeated-verification/calibration-audit.mjs';
import {
  receiptPayload,
  auditReviewers,
} from '../scripts/experiments/repeated-verification/reviewer-receipts.mjs';
const hash = (x) => createHash('sha256').update(x).digest('hex');
function fixture() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const rows = ['C4', 'C6', 'C7'].map((caseId) => ({
    caseId,
    packetDigest: hash(caseId),
    ballots: ['one', 'two'].map((reviewer) => ({
      reviewer,
      defect: false,
      humanRequired: true,
      rationale: caseId + reviewer,
      evidenceIds: [],
    })),
  }));
  const packetPin = hash(rows.map((r) => r.caseId + ':' + r.packetDigest).join('\n'));
  const bytes = Buffer.from(encode(rows, packetPin));
  const trust = {
    exercise: 'study-1',
    roster: { one: 'alice', two: 'bob' },
    hostKey: publicKey,
    pin: hash(bytes),
    packetPin,
  };
  const receipts = rows.flatMap((row) =>
    row.ballots.map((vote) => {
      const r = {
        caseId: row.caseId,
        reviewer: vote.reviewer,
        subject: trust.roster[vote.reviewer],
        session: (row.caseId + vote.reviewer).toLowerCase(),
        isolated: true,
        peerVisible: false,
        answerVisible: false,
      };
      return {
        ...r,
        signature: sign(
          null,
          receiptPayload(
            trust.exercise,
            JSON.parse(bytes).inventoryDigest,
            row.caseId,
            row.packetDigest,
            vote,
            r
          ),
          privateKey
        ).toString('hex'),
      };
    })
  );
  return {
    bytes,
    trust,
    receipts,
    rows,
    privateKey,
    run: () => auditReviewers(bytes, trust, receipts),
  };
}
test('complete host evidence never promotes labels', () => {
  const f = fixture();
  f.receipts.reverse();
  assert.deepEqual(f.run(), {
    records: 3,
    agreements: 3,
    eligible: 0,
    verifiedReceipts: 6,
    missingReceipts: 0,
    hostEvidence: 'complete',
  });
});
test('legacy or partial receipts remain unknown', () => {
  const f = fixture();
  f.receipts.pop();
  assert.equal(f.run().hostEvidence, 'unknown');
  f.receipts.length = 0;
  assert.equal(f.run().missingReceipts, 6);
});
test('reject forged or reassigned receipts', () => {
  for (const patch of [
    { caseId: 'C6' },
    { subject: 'bob' },
    { reviewer: 'two' },
    { session: 'other' },
    { signature: '0'.repeat(128) },
  ]) {
    const f = fixture();
    Object.assign(f.receipts[0], patch);
    assert.throws(f.run);
  }
});
test('reject signed non-independent sessions', () => {
  for (const patch of [
    { isolated: false },
    { answerVisible: true },
    { peerVisible: true },
    { session: 'c4two' },
  ]) {
    const f = fixture(),
      r = f.receipts[0];
    Object.assign(r, patch);
    r.signature = sign(
      null,
      receiptPayload(
        f.trust.exercise,
        JSON.parse(f.bytes).inventoryDigest,
        'C4',
        hash('C4'),
        f.rows[0].ballots[0],
        r
      ),
      f.privateKey
    ).toString('hex');
    assert.throws(f.run);
  }
});
test('reject duplicate slots, shared identity, stale exercise and untrusted key', () => {
  for (const mutate of [
    (f) => f.receipts.push(f.receipts[0]),
    (f) => (f.trust.roster.two = 'alice'),
    (f) => (f.trust.exercise = 'study-2'),
    (f) => (f.trust.hostKey = generateKeyPairSync('ed25519').publicKey),
  ]) {
    const f = fixture();
    mutate(f);
    assert.throws(f.run);
  }
});
test('archive rewrite with refreshed digest cannot reuse old vote receipts', () => {
  const f = fixture();
  f.rows[0].ballots[0].rationale = 'changed';
  const bytes = Buffer.from(encode(f.rows, f.trust.packetPin));
  assert.throws(
    () => auditReviewers(bytes, { ...f.trust, pin: hash(bytes) }, f.receipts),
    /unbound/
  );
});
test('reject a receipt signed for another source inventory', () => {
  const f = fixture();
  const r = f.receipts[0];
  r.signature = sign(
    null,
    receiptPayload(f.trust.exercise, hash('other'), 'C4', hash('C4'), f.rows[0].ballots[0], r),
    f.privateKey
  ).toString('hex');
  assert.throws(f.run, /unbound/);
});
test('all subsets preserve calibration-only status', () => {
  const f = fixture();
  for (let mask = 0; mask < 64; mask++) {
    const subset = f.receipts.filter((_, i) => mask & (1 << i));
    const result = auditReviewers(f.bytes, f.trust, subset);
    assert.equal(result.hostEvidence, mask === 63 ? 'complete' : 'unknown');
    assert.equal(result.eligible, 0);
    assert.equal(result.missingReceipts, 6 - subset.length);
  }
});
