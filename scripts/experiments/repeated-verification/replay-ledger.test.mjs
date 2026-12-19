import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinLedger } from './replay-ledger.mjs';
import { snapshotId } from './replay-check.mjs';

const s = {
  caseId: 'C1',
  pr: 1,
  base: '1'.repeat(40),
  head: '2'.repeat(40),
  mergeBase: '3'.repeat(40),
  reviewAt: '2026-01-01T00:00:00Z',
  spec: 'fixture',
  diffDigest: '4'.repeat(64),
};
const packets = ['git', 'git-u0', 'unified', 'manual'].map((route, i) => ({
  route,
  digest: String(i + 4).repeat(64),
  startTree: 'a'.repeat(40),
  endTree: 'b'.repeat(40),
}));
const condition = {
  instructionDigest: 'prompt',
  skillVersion: '1',
  model: 'fixture',
  harness: 'test',
};
const blockId = snapshotId(s) + '-r1';
function fixture() {
  const slots = [0, 0, 0, 1, 2, 3].map((k, i) => {
    const name = i < 3 ? 'A3' : 'B3';
    return {
      blockId,
      condition: name,
      pass: (i % 3) + 1,
      attempt: 1,
      route: packets[k].route,
      digest: packets[k].digest,
      row: {
        status: 'ok',
        executionRef: String(i),
        matches: [],
        falsePositives: [],
        evaluation: {
          executionContext: { model: 'fixture' },
          metadata: { blockId, condition: name, runId: 'run' + i },
        },
      },
    };
  });
  const passes = slots.map(({ condition: name, pass: slot, route, digest }, i) => ({
    condition: name,
    slot,
    route,
    digest,
    blockId,
    runId: 'run' + i,
    pass: {
      snapshotDigest: snapshotId(s),
      executionId: String(i),
      condition: { ...condition },
      cached: false,
      status: 'completed',
      findings: [],
      record: {
        llmNotExecuted: false,
        reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
      },
    },
  }));
  return { slots, passes, measure: () => joinLedger(s, packets, 1, slots, condition, passes) };
}
test('RR ledger counts six physical passes, never a seventh or a quality verdict', () => {
  const { ledgers } = fixture().measure();
  assert.deepEqual(Object.keys(ledgers), ['A3', 'B3']);
  for (const l of Object.values(ledgers)) {
    assert.equal(l.validPassCount, 3);
    assert.equal(l.qualityAssured, false);
  }
});
test('reject mismatched receipt, cached, stale, partial, unexecuted and extra attempts', () => {
  for (const mutate of [
    (e) => (e.digest = 'wrong'),
    (e) => (e.pass.cached = true),
    (e) => (e.pass.snapshotDigest = 'other'),
    (e) => (e.pass.record.reviewCoverage.status = 'partial'),
    (e) => (e.pass.record.llmNotExecuted = true),
    (e) => (e.pass.condition.model = 'other'),
    (e) => (e.runId = 'wrong'),
  ]) {
    const f = fixture();
    mutate(f.passes[1]);
    assert.throws(f.measure);
  }
  const f = fixture();
  f.passes.push(f.passes[0]);
  assert.throws(f.measure);
});
test('missing and timed out attempts remain visible', () => {
  const f = fixture();
  f.slots[3].row = { status: 'missing' };
  f.slots[3].attempt = 0;
  f.passes.splice(3, 1);
  f.slots[4].row = { status: 'timeout', executionRef: '4' };
  f.passes[3].pass.status = 'timed_out';
  f.passes[3].runId = null;
  const b = f.measure().ledgers.B3;
  assert.equal(b.validPassCount, 1);
  assert.equal(b.excluded[0].reason, 'timed-out');
});

test('reject adjudications without any observed finding', () => {
  for (const key of ['matches', 'falsePositives']) {
    const f = fixture();
    f.slots[0].row[key] = ['a'];
    assert.throws(f.measure, /without findings/);
  }
});

test('reject indistinguishable packet receipts before slot binding', () => {
  const { slots, passes } = fixture();
  const repeated = packets.map((p) => ({ ...p, digest: s.diffDigest }));
  for (const entry of [...slots, ...passes]) entry.digest = s.diffDigest;
  assert.throws(() => joinLedger(s, repeated, 1, slots, condition, passes), /indistinguishable/);
});

test('reject duplicate and padded execution and run IDs across arms', () => {
  for (const pad of ['', ' ', '\t']) {
    const f = fixture();
    f.slots[3].row.executionRef = f.passes[3].pass.executionId = '0' + pad;
    assert.throws(f.measure, /invalid execution reference/);
    const g = fixture();
    g.slots[3].row.evaluation.metadata.runId = g.passes[3].runId = 'run0' + pad;
    assert.throws(g.measure, /invalid run/);
  }
});
