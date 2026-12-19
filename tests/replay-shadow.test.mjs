import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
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

// #3102 may land after this adapter. Run automatically when co-installed.
const shadow = new URL('../scripts/experiments/risk-shadow.mjs', import.meta.url);
test(
  'replay to #3100 shadow denominator',
  { skip: existsSync(shadow) ? false : 'requires #3102' },
  async () => {
    const { evaluateShadow } = await import(shadow.href);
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
  }
);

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
