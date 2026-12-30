import test from 'node:test';
import assert from 'node:assert/strict';
import { monitor } from './monitor.mjs';

const t = {
  id: 'private-test',
  ac: 'search',
  condition: 'retain',
  steps: ['type', 'old-response', 'inspect'],
  strength: 2,
  skip: false,
};
const snap = (...tests) => ({ tests });
const base = snap(t);
const replacement = { ...t, id: 'new' };
const gap = snap({ ...replacement, steps: ['type', 'inspect'] });
test('rename vs omitted stale response', () => {
  assert.deepEqual(
    monitor(base, snap(replacement)).diff.map((d) => d.kind),
    ['rename']
  );
  const r = monitor(base, gap);
  assert.equal(r.active[0].reason, 'operation-order');
  assert.equal(r.review.status, 'not-run');
  assert.ok(!JSON.stringify(r).includes('private-test'));
});
test('replay, missing baseline, continued, resolved', () => {
  const first = monitor(null, base);
  assert.equal(first.baseline, false);
  const lost = monitor(base, gap, null, first);
  assert.deepEqual(monitor(base, gap, null, lost), lost);
  const pending = monitor(null, gap, null, lost);
  assert.equal(pending.active.length, 1);
  assert.equal(monitor(gap, gap, null, pending).active[0].state, 'continued');
  assert.equal(monitor(gap, snap(t, ...gap.tests), null, lost).resolved.length, 1);
});
test('review state and redaction', () => {
  const review = { independent: false, disagree: true, examples: ['secret'], limits: ['unknown'] };
  const r = monitor(base, gap, review);
  assert.equal(r.review.status, 'unverified');
  assert.equal(r.review.disagree, true);
  assert.ok(!JSON.stringify(r).includes('secret'));
  assert.equal(monitor(base, gap, { ...review, independent: true }).review.status, 'disagreement');
});
test('skip, weakening, deletion, retirement, ambiguity', () => {
  assert.equal(monitor(base, snap({ ...t, skip: true })).active[0].reason, 'skip');
  assert.equal(monitor(base, snap({ ...t, strength: 1 })).active[0].reason, 'weakened');
  assert.equal(monitor(base, snap()).active[0].reason, 'deleted');
  assert.deepEqual(
    monitor(base, { tests: [], retired: [{ ac: t.ac, condition: t.condition }] }).active,
    []
  );
  assert.throws(() => monitor(base, snap(t, t)));
});
test('empty review proves nothing', () => {
  assert.equal(
    monitor(base, gap, { independent: true, disagree: false, examples: [], limits: [] }).review
      .status,
    'unverified'
  );
});
