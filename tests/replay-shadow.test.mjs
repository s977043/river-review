import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { evaluateShadow } from '../scripts/experiments/risk-shadow.mjs';
import { snapshotId } from '../scripts/experiments/repeated-verification/replay-check.mjs';
import {
  inventoryRows,
  calibrationRows,
} from '../scripts/experiments/repeated-verification/replay-shadow.mjs';

const inventory = JSON.parse(
  readFileSync(
    new URL('../scripts/experiments/repeated-verification/review-sources.json', import.meta.url),
    'utf8'
  )
);
const holdout = [{ pr: 105, caseId: 'C105', rootCauseId: 'root105' }];
function packet(pr = 101, humanRequired = false) {
  const snapshot = {
    caseId: 'C' + pr,
    pr,
    base: 'a'.repeat(40),
    head: 'b'.repeat(40),
    mergeBase: 'c'.repeat(40),
    reviewAt: '2026-10-01T00:00:00Z',
    spec: 'control',
    diffDigest: 'd'.repeat(64),
  };
  const id = snapshotId(snapshot);
  return {
    origin: 'synthetic',
    split: 'calibration',
    rootCauseId: 'root' + pr,
    snapshot,
    observation: {
      snapshotId: id,
      current: 'field',
      policy: snapshot.base,
      plan: 'aligned',
      operations: ['add-test'],
      evidence: { snapshotId: id, revision: snapshot.head, complete: true },
    },
    votes: ['one', 'two'].map((reviewer) => ({
      reviewer,
      snapshotId: id,
      independent: true,
      rationale: 'fixture',
      defect: false,
      humanRequired,
    })),
  };
}

test('unverified historical metadata is never a review snapshot', () => {
  const rows = inventoryRows(inventory);
  assert.equal(rows.length, 9);
  for (const [i, row] of rows.entries()) {
    assert.equal(row.oracle.reason, inventory[i].reason);
    assert.equal(row.head, undefined);
    assert.equal(row.oracle.humanRequired, undefined);
  }
  assert.throws(() => inventoryRows([{ ...inventory[0], status: 'clean' }]), /unresolved/);
});

test('holdout, duplicate, wrong cohort and altered snapshot are rejected', () => {
  const p = packet();
  assert.throws(() => calibrationRows([p], [{ ...holdout[0], pr: 101 }]), /cohort/);
  assert.throws(() => calibrationRows([p, p], holdout), /duplicate/);
  for (const patch of [{ origin: 'real' }, { split: 'final' }])
    assert.throws(() => calibrationRows([{ ...p, ...patch }], holdout), /cohort/);
  p.snapshot.spec = 'changed';
  assert.throws(() => calibrationRows([p], holdout), /mismatch/);
});

for (const patch of [
  { reviewer: 'one' },
  { snapshotId: 'stale' },
  { independent: false },
  { rationale: '' },
  { defect: true },
  { humanRequired: true },
]) {
  test('uncertain label ' + JSON.stringify(patch), () => {
    const p = packet();
    Object.assign(p.votes[1], patch);
    const [row] = calibrationRows([p], holdout);
    assert.ok(row.oracle.reason);
    assert.equal(row.oracle.humanRequired, undefined);
  });
}
test('defect and human oversight are independent axes', () => {
  const [row] = calibrationRows([packet(101, true)], holdout);
  assert.equal(row.oracle.defect, false);
  assert.equal(row.oracle.humanRequired, true);
});

test('replay to #3100 shadow denominator', () => {
  const missing = packet(103);
  missing.votes = [];
  const stale = packet(104);
  stale.observation.evidence.snapshotId = 'stale';
  const [s, r] = evaluateShadow([
    ...inventoryRows(inventory),
    ...calibrationRows([packet(), packet(102, true), missing, stale], holdout),
  ]);
  assert.equal(r.unknown, 9);
  assert.equal(
    r.cases.some((c) => c.candidate),
    false
  );
  assert.deepEqual([r.n, r.rate, r.wilson95], [0, null, null]);
  assert.deepEqual([s.n, s.errors, s.unknown, s.rate], [2, ['C102'], 1, 0.5]);
  assert.ok(s.cases[3].reasons.includes('evidence'));
});

test('no empty split, duplicates or shared root cause', () => {
  assert.throws(() => calibrationRows([packet()], []), /holdout/);
  assert.throws(() => calibrationRows([packet()], holdout.concat(holdout)), /duplicate/);
  assert.throws(
    () => calibrationRows([packet()], [{ ...holdout[0], rootCauseId: 'root101' }]),
    /duplicate/
  );
  assert.throws(
    () => inventoryRows([inventory[0], { ...inventory[0], caseId: 'C999' }]),
    /duplicate/
  );
});

test('reject null revisions even with freshly bound evidence', () => {
  for (const key of ['base', 'head', 'mergeBase']) {
    const p = packet();
    p.snapshot[key] = '0'.repeat(40);
    const id = snapshotId(p.snapshot);
    p.observation.snapshotId = id;
    p.observation.policy = p.snapshot.base;
    p.observation.evidence = { snapshotId: id, revision: p.snapshot.head, complete: true };
    for (const vote of p.votes) vote.snapshotId = id;
    assert.throws(() => calibrationRows([p], holdout), /null revision/);
  }
});

test('direct positive votes require identical nonempty evidence sets', () => {
  const p = packet(101, true);
  for (const vote of p.votes) vote.defect = true;
  for (const ids of [
    undefined,
    null,
    [],
    'a',
    ['a'],
    ['a', 'c'],
    ['a', 'a', 'b'],
    ['a', ' b'],
    ['a', 1],
    Array(2),
  ]) {
    p.votes[0].evidenceIds = ['a', 'b'];
    p.votes[1].evidenceIds = ids;
    const rows = calibrationRows([p], holdout);
    assert.ok(rows[0].oracle.reason);
    const [s] = evaluateShadow(rows);
    assert.deepEqual([s.n, s.unknown, s.rate], [0, 1, null]);
  }
  for (const ids of [undefined, [], ['a', 'a'], [' '], ['a', 1]]) {
    for (const v of p.votes) v.evidenceIds = ids;
    assert.ok(calibrationRows([p], holdout)[0].oracle.reason);
  }
});

test('direct evidence is order independent and leaves input untouched', () => {
  const p = packet();
  for (const v of p.votes) v.defect = true;
  p.votes[0].evidenceIds = Object.freeze(['b', 'a']);
  p.votes[1].evidenceIds = ['a', 'b'];
  const [row] = calibrationRows([p], holdout);
  assert.equal(row.oracle.defect, true);
  assert.equal(row.oracle.humanRequired, false);
  assert.equal(evaluateShadow([row])[0].n, 1);
});

test('negative votes cannot claim evidence for a defect', () => {
  const p = packet();
  p.votes[0].evidenceIds = ['a'];
  assert.ok(calibrationRows([p], holdout)[0].oracle.reason);
  p.votes[0].evidenceIds = [];
  assert.equal(calibrationRows([p], holdout)[0].oracle.defect, false);
});
