import { spawnSync } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openIssuer } from '../scripts/experiments/repeated-verification/receipt-issuer.mjs';
import { encode } from '../scripts/experiments/repeated-verification/calibration-audit.mjs';
import { auditReviewers } from '../scripts/experiments/repeated-verification/reviewer-receipts.mjs';

const hash = (x) => createHash('sha256').update(x).digest('hex');
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'rr-issuer-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const { privateKey, publicKey: hostKey } = generateKeyPairSync('ed25519');
  const roster = { one: 'alice', two: 'bob' };
  const rows = ['C4', 'C6', 'C7'].map((caseId) => ({
    caseId,
    packetDigest: hash(caseId),
    ballots: Object.keys(roster).map((reviewer) => ({
      reviewer,
      defect: false,
      humanRequired: true,
      rationale: caseId + reviewer,
      evidenceIds: [],
    })),
  }));
  const packetPin = hash(rows.map((r) => r.caseId + ':' + r.packetDigest).join('\n'));
  const bytes = Buffer.from(encode(rows, packetPin));
  const { inventoryDigest } = JSON.parse(bytes);
  const exercise = 'round-1';
  const events = rows.flatMap(({ caseId, packetDigest, ballots }) =>
    ballots.map((vote) => ({
      exercise,
      inventoryDigest,
      caseId,
      packetDigest,
      vote,
      authenticated: true,
      sealed: true,
      subject: roster[vote.reviewer],
      session: caseId.toLowerCase() + vote.reviewer,
      isolated: true,
      peerVisible: false,
      answerVisible: false,
    }))
  );
  const config = {
    path: join(dir, 'ledger.db'),
    privateKey,
    hostKey,
    roster,
    exercise,
    inventoryDigest,
    packetPin,
    packets: Object.fromEntries(rows.map((r) => [r.caseId, r.packetDigest])),
    readSealedSession: (i) => JSON.stringify(events[i]),
  };
  return { config, events, bytes };
}
test('host issuance through archive verification stays calibration only', (t) => {
  const { config, events, bytes } = fixture(t);
  const host = openIssuer({ ...config, initialize: true });
  try {
    const receipts = events.map((_, i) => host.issue(i));
    const result = auditReviewers(bytes, { ...config, pin: hash(bytes) }, receipts);
    assert.equal(result.hostEvidence, 'complete');
    assert.equal(result.eligible, 0);
  } finally {
    host.close();
  }
});
test('untrusted or exposed sessions cannot consume a slot', (t) => {
  const { config, events } = fixture(t);
  const host = openIssuer({ ...config, initialize: true });
  try {
    const original = events[0];
    for (const patch of [
      { authenticated: false },
      { sealed: false },
      { authenticated: undefined },
      { isolated: undefined },
      { peerVisible: undefined },
      { answerVisible: undefined },
      { sealed: undefined },
      { isolated: false },
      { peerVisible: true },
      { answerVisible: true },
      { packetDigest: hash('other') },
      { exercise: 'other' },
      { inventoryDigest: hash('other') },
    ]) {
      events[0] = { ...original, ...patch };
      assert.throws(() => host.issue(0), /untrusted session/);
    }
    for (const subject of ['bob', 'unregistered', undefined]) {
      events[0] = { ...original, subject };
      assert.throws(() => host.issue(0), /identity mismatch/);
    }
    for (const patch of [
      { session: '' },
      { vote: { ...original.vote, rationale: '' } },
    ]) {
      events[0] = { ...original, ...patch };
      assert.throws(() => host.issue(0));
    }
    events[0] = original;
    assert.equal(host.issue(0).subject, 'alice');
  } finally {
    host.close();
  }
});
test('concurrent handles and reopened ledger reject session and slot reuse', (t) => {
  const { config, events } = fixture(t);
  const first = openIssuer({ ...config, initialize: true }),
    second = openIssuer(config);
  try {
    first.issue(0);
    events[1].session = events[0].session;
    assert.throws(() => second.issue(1), /UNIQUE/);
  } finally {
    first.close();
    second.close();
  }
  const reopened = openIssuer(config);
  try {
    events[0].session = 'fresh';
    assert.throws(() => reopened.issue(0), /UNIQUE/);
  } finally {
    reopened.close();
  }
  assert.throws(
    () => openIssuer({ ...config, roster: { one: 'eve', two: 'bob' } }),
    /policy changed/
  );
});
test('invalid pins and key mismatch fail before issuance', (t) => {
  const { config } = fixture(t);
  for (const patch of [
    { path: ':memory:' },
    { packetPin: hash('other') },
    { inventoryDigest: hash('other') },
    { privateKey: generateKeyPairSync('ed25519').privateKey },
  ]) {
    assert.throws(() => openIssuer({ ...config, initialize: true, ...patch }));
  }
});

test('resume requires the original ledger and initialization is exclusive', (t) => {
  const { config } = fixture(t);
  assert.throws(() => openIssuer(config), /ENOENT/);
  openIssuer({ ...config, initialize: true }).close();
  assert.throws(() => openIssuer({ ...config, initialize: true }), /EEXIST/);
  assert.throws(() => openIssuer({ ...config, exercise: 'another' }), /policy changed/);
  rmSync(config.path);
  assert.throws(() => openIssuer(config), /ENOENT/);
});

test('lost response after process exit recovers the committed receipt without reissuing', (t) => {
  const { config, events, bytes } = fixture(t);
  const moduleUrl = new URL(
    '../scripts/experiments/repeated-verification/receipt-issuer.mjs',
    import.meta.url
  );
  const child = spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
        import { createPrivateKey, createPublicKey } from 'node:crypto';
        import { readFileSync } from 'node:fs';
        const { openIssuer } = await import(${JSON.stringify(moduleUrl.href)});
        const { settings, event, pem } = JSON.parse(readFileSync(0, 'utf8'));
        const privateKey = createPrivateKey(pem);
        const host = openIssuer({
          ...settings,
          privateKey,
          hostKey: createPublicKey(privateKey),
          initialize: true,
          readSealedSession: () => JSON.stringify(event),
        });
        host.issue('sealed');
        process.exit(37);
      `,
    ],
    {
      timeout: 15000,
      input: JSON.stringify({
        settings: { ...config, privateKey: undefined, hostKey: undefined },
        event: events[0],
        pem: config.privateKey.export({ format: 'pem', type: 'pkcs8' }),
      }),
    }
  );
  assert.equal(child.status, 37, child.stderr?.toString());
  const host = openIssuer(config);
  try {
    assert.throws(() => host.issue(0), /UNIQUE/);
    const ledger = new DatabaseSync(config.path, { readOnly: true });
    let recovered;
    try {
      const rows = ledger.prepare('SELECT evidence FROM issued').all();
      assert.equal(rows.length, 1);
      recovered = JSON.parse(rows[0].evidence);
    } finally {
      ledger.close();
    }
    const receipts = [recovered, ...events.slice(1).map((_, i) => host.issue(i + 1))];
    const result = auditReviewers(bytes, { ...config, pin: hash(bytes) }, receipts);
    assert.equal(result.hostEvidence, 'complete');
    assert.equal(result.eligible, 0);
  } finally {
    host.close();
  }
});
