import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { audit, compare, measure, mutations } from '../scripts/experiments/qa-ai/axes.mjs';
import { sweep } from '../scripts/experiments/qa-ai/axes-sweep.mjs';

test('repair keeps the budget, fills two gaps and does not mutate the proposal', () => {
  const original = ['held', 'used', 'ok', 'reason'];
  const result = audit(Object.freeze(original));
  assert.deepEqual(result.missing, ['effect', 'invariant']);
  assert.deepEqual(result.repaired, ['held', 'sum', 'ok', 'audit']);
  assert.deepEqual(audit(result.repaired).repaired, result.repaired);
  assert.throws(() => audit(['held', 'ok', 'ok', 'sum']));
  assert.throws(() => audit(['held', 'unknown', 'audit', 'sum']));
  assert.throws(() => compare({ free: original, axes: { state: ['ok'] } }));
});
test('reported bits, reasons and side effects can fail independently', () => {
  const checks = {
    ok: ['emptyOk', 'busyOk'],
    reason: ['badReason'],
    audit: ['dropAudit', 'auditOnReject'],
    notice: ['dropNotice', 'doubleNotice'],
  };
  for (const [field, expected] of Object.entries(checks)) {
    const observed = measure([field]).witnesses;
    assert.deepEqual(
      Object.values(checks)
        .flat()
        .filter((id) => id in observed),
      expected
    );
  }
});
test('coverage of every category still leaves individual checks unselected', () => {
  const file = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/axes-report.mjs', import.meta.url)
  );
  const rows = JSON.parse(execFileSync(process.execPath, [file], { encoding: 'utf8' }));
  assert.equal(rows.length, 2);
  assert.equal(mutations.length, 15);
  for (const row of rows) {
    assert.deepEqual(row.freeAudit.missing, []);
    assert.deepEqual(row.freeAudit.unchecked, ['used', 'ok', 'notice', 'monotone']);
    assert.deepEqual(row.free, row.axes);
    assert.deepEqual(row.freeRepaired, row.free);
    assert.deepEqual(row.axesRepaired, row.axes);
    assert.deepEqual(row.axes.missed, ['emptyOk', 'busyOk', 'dropNotice', 'doubleNotice']);
    assert.deepEqual(row.fixed.missed, ['badReason', 'dropNotice', 'doubleNotice']);
    assert.deepEqual(row.full.missed, []);
    assert.equal(row.full.witnesses.dropNotice, 'hc');
    assert.equal(row.full.witnesses.busyOk, 'hhh');
  }
});
test('post hoc sweep includes losses and separates complete selections', () => {
  assert.deepEqual(sweep(), {
    complete: 384,
    improved: 690,
    sameIds: 48,
    swappedIds: 348,
    worse: 210,
  });
});
