// #3170. Public synthetic replay only. No production approval or persistent writes.
// python3 -B ../PlanGate/tests/kg_plan.py | node tests/kg-memory.test.mjs --demo
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { projectFindingEvidenceState } from '../src/lib/finding-evidence-state.mjs';
import { projectQaEvidence } from '../src/lib/qa-evidence-projection.mjs';

// PlanGate #1769 public decision d3, v2. Changing the decision requires new QA.
const decisionDigest = 'd735d5a6be08ca75fe33533a0160d1bb309bb8cf9204e5b2f58d61ec504bdbdb';
const observedAt = '2026-12-04T00:00:00Z';
const target = {
  claim: 'legacy dispatch races',
  revision: 'v2',
  criterion: 'AC-dispatch',
  evidence_ref: 'demo/I1/junit#dispatch',
  decision_digest: decisionDigest,
};

function sorted(value) {
  if (Array.isArray(value)) return value.map(sorted);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sorted(value[key])]),
  );
}

function digest(decision) {
  return createHash('sha256')
    .update(JSON.stringify(sorted(decision)))
    .digest('hex');
}

function fixture() {
  return {
    ...target,
    validation: { finalStatus: 'confirmed' },
    author: 'demo/dev',
    verifier: 'demo/qa',
    verified_at: '2026-12-03T00:00:00Z',
    expires_at: '2026-12-31T00:00:00Z',
    projection: { total: 1, verified: 1, unverified: 0 },
    // Synthetic parsed JUnit rows. No XML parser or identity attestation here.
    rows: [{ ...target, passed: true }],
    conflict: false,
  };
}

function assess(record, currentDigest, now = observedAt) {
  const reject = (reason) => ({ eligible: false, reason });
  if (currentDigest !== decisionDigest) return reject('decision-changed');
  const matches = (row) => Object.entries(target).every(([k, v]) => row?.[k] === v);
  if (!matches(record)) return reject('target-mismatch');
  const finding = projectFindingEvidenceState(record);
  if (finding.state !== 'established') return reject(finding.state);
  if (record.conflict !== false) return reject('conflict');
  if (record.author !== 'demo/dev' || record.verifier !== 'demo/qa') return reject('independence');
  const baseline = fixture();
  if (!(
    record.verified_at === baseline.verified_at &&
    record.expires_at === baseline.expires_at &&
    Date.parse(record.verified_at) <= Date.parse(now) &&
    Date.parse(now) < Date.parse(record.expires_at)
  ))
    return reject('time');
  const ac = projectQaEvidence(record)?.acceptanceCriteria;
  if (ac?.total !== 1 || ac.verified !== 1 || ac.unverified !== 0) return reject('incomplete');
  if (!Array.isArray(record.rows) || record.rows.length !== 1) return reject('junit-count');
  const [row] = record.rows;
  if (!matches(row) || row.passed !== true) return reject('junit-mismatch');
  return {
    eligible: true,
    ...target,
    verifier: record.verifier,
    verified_at: record.verified_at,
    expires_at: record.expires_at,
    finding: finding.state,
    fix_verified: true,
  };
}

if (process.argv[2] === '--demo') {
  const decision = JSON.parse(readFileSync(0, 'utf8'));
  const result = assess(fixture(), digest(decision));
  process.stdout.write(JSON.stringify(result) + '\n');
  if (!result.eligible) process.exitCode = 1;
} else {
  test('public reference is eligible without changing the source', () => {
    const data = fixture();
    assert.equal(assess(data, decisionDigest).eligible, true);
    assert.deepEqual(data, fixture());
  });
  test('changed PlanGate decision invalidates the prior QA', () => {
    assert.deepEqual(assess(fixture(), digest({ id: 'd4' })), {
      eligible: false,
      reason: 'decision-changed',
    });
  });
  for (const [label, patch, reason] of [
    ['unresolved', { validation: {} }, 'unresolved'],
    ['refuted', { validation: { finalStatus: 'dismissed-by-evidence' } }, 'refuted'],
    ['same actor', { verifier: 'demo/dev' }, 'independence'],
    ['unknown verifier', { verifier: null }, 'independence'],
    ['old revision', { revision: 'v1' }, 'target-mismatch'],
    ['other claim', { claim: 'wrong' }, 'target-mismatch'],
    ['wrong criterion', { criterion: 'other' }, 'target-mismatch'],
    ['contradiction', { conflict: true }, 'conflict'],
    ['finding only', { projection: null }, 'incomplete'],
    ['missing JUnit', { rows: [] }, 'junit-count'],
    ['duplicate JUnit', { rows: fixture().rows.concat(fixture().rows) }, 'junit-count'],
    ['stale row', { rows: [{ ...target, revision: 'v1', passed: true }] }, 'junit-mismatch'],
    ['failed test', { rows: [{ ...target, passed: false }] }, 'junit-mismatch'],
    [
      'other evidence',
      { rows: [{ ...target, evidence_ref: 'other', passed: true }] },
      'junit-mismatch',
    ],
  ]) {
    test('reject ' + label, () => {
      assert.deepEqual(assess({ ...fixture(), ...patch }, decisionDigest), {
        eligible: false,
        reason,
      });
    });
  }
  test('reject expired and future evidence', () => {
    for (const now of [fixture().expires_at, '2026-12-01T00:00:00Z']) {
      assert.deepEqual(assess(fixture(), decisionDigest, now), { eligible: false, reason: 'time' });
    }
  });
}
