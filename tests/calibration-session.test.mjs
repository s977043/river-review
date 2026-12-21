// Synthetic host integration only. Test keys stand in for provisioned reviewer credentials.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, randomUUID, verify } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { encode } from '../scripts/experiments/repeated-verification/calibration-audit.mjs';
import { openIssuer } from '../scripts/experiments/repeated-verification/receipt-issuer.mjs';
import { auditReviewers } from '../scripts/experiments/repeated-verification/reviewer-receipts.mjs';

const hash = (data) => createHash('sha256').update(data).digest('hex');
const keys = () => generateKeyPairSync('ed25519');

// Fixed worker code only. No untrusted code, inherited environment or shared job directory.
function respond(dir, request, privateKey) {
  const result = spawnSync(
    process.execPath,
    [
      '--permission',
      '--input-type=module',
      '-e',
      `
    import { sign } from 'node:crypto';
    import { readFileSync } from 'node:fs';
    const { challenge, patch, key } = JSON.parse(readFileSync(0, 'utf8'));
    const restricted = ['fs.read', 'fs.write', 'child', 'worker'].every(
      (scope) => !process.permission.has(scope)
    );
    if (!restricted || process.env.HOME || process.env.PATH || process.env.NODE_OPTIONS) process.exit(2);
    const vote = { defect: false, humanRequired: !(challenge.caseId === "C7" && challenge.subject === "bob"), rationale: patch, evidenceIds: [] };
    const payload = JSON.stringify(['rr-test-session-v1', challenge, vote]);
    const signature = sign(null, Buffer.from(payload), key).toString('hex');
    console.log(JSON.stringify({ vote, signature }));
 `,
    ],
    {
      cwd: dir,
      env: {},
      timeout: 10000,
      encoding: 'utf8',
      input: JSON.stringify({
        ...request,
        key: privateKey.export({ format: 'pem', type: 'pkcs8' }),
      }),
    }
  );
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('six separate calibration workers authenticate before host issuance', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'rr-sessions-'));

  const host = keys();
  const reviewers = { one: keys(), two: keys() };
  const roster = { one: 'alice', two: 'bob' };
  const exercise = randomUUID();
  const rows = ['C4', 'C6', 'C7'].map((caseId) => ({
    caseId,
    packetDigest: hash('patch-' + caseId),
    ballots: [],
  }));
  const packetPin = hash(rows.map((r) => r.caseId + ':' + r.packetDigest).join('\n'));
  const { inventoryDigest } = JSON.parse(encode(rows, packetPin));
  const sealed = new Map();
  const trust = { exercise, inventoryDigest, packetPin, roster, hostKey: host.publicKey };
  const issuer = openIssuer({
    ...trust,
    path: join(root, 'ledger.db'),
    initialize: true,
    privateKey: host.privateKey,
    packets: Object.fromEntries(rows.map((r) => [r.caseId, r.packetDigest])),
    readSealedSession: (id) => sealed.get(id),
  });
  t.after(() => {
    issuer.close();
    rmSync(root, { recursive: true, force: true });
  });
  const receipts = [];
  const prior = new Map();
  const originals = new Map();
  for (const row of rows) {
    for (const reviewer of Object.keys(roster)) {
      const session = randomUUID();
      const subject = roster[reviewer];
      const challenge = {
        exercise,
        inventoryDigest,
        caseId: row.caseId,
        packetDigest: row.packetDigest,
        subject,
        session,
      };
      const patch = 'patch-' + row.caseId;
      assert.equal(hash(patch), challenge.packetDigest);
      const response = respond(
        mkdtempSync(join(root, 'worker-')),
        { challenge, patch },
        reviewers[reviewer].privateKey
      );
      const original = JSON.stringify(response.vote);
      function accept(expected, reply, publicKey = reviewers[reviewer].publicKey) {
        const payload = Buffer.from(JSON.stringify(['rr-test-session-v1', expected, reply.vote]));
        const authenticated = verify(null, payload, publicKey, Buffer.from(reply.signature, 'hex'));
        if (!authenticated) throw new Error('invalid worker signature');
        const vote = { ...reply.vote, reviewer };
        sealed.set(
          expected.session,
          JSON.stringify({
            ...expected,
            vote,
            authenticated,
            sealed: true,
            isolated: true,
            peerVisible: false,
            answerVisible: false,
          })
        );
        receipts.push(issuer.issue(expected.session));
        row.ballots.push(vote);
      }
      function reject(...args) {
        const count = receipts.length;
        assert.throws(() => accept(...args), /invalid worker signature/);
        assert.equal(sealed.size, count);
        assert.equal(receipts.length, count);
      }
      reject({ ...challenge, session: randomUUID() }, response);
      reject({ ...challenge, packetDigest: hash('other') }, response);
      reject(challenge, { ...response, vote: { ...response.vote, defect: true } });
      const other = reviewer === 'one' ? 'two' : 'one';
      reject(challenge, response, reviewers[other].publicKey);
      if (prior.has(reviewer)) reject(challenge, prior.get(reviewer));
      prior.set(reviewer, response);
      accept(challenge, response);
      originals.set(row.caseId + ':' + reviewer, original);
    }
  }
  const bytes = Buffer.from(encode(rows, packetPin));
  const summary = auditReviewers(bytes, { ...trust, pin: hash(bytes) }, receipts);
  for (const record of JSON.parse(bytes).records) {
    for (const { reviewer, ...vote } of record.ballots) {
      const slot = record.caseId + ':' + reviewer;
      assert.deepEqual(vote, JSON.parse(originals.get(slot)));
      originals.delete(slot);
    }
  }
  assert.equal(originals.size, 0);
  assert.equal(summary.agreements, 2);
  assert.equal(summary.hostEvidence, 'complete');
  assert.equal(summary.verifiedReceipts, 6);
  assert.equal(summary.eligible, 0);
});
