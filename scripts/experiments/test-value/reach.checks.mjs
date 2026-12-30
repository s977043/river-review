import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnose } from './mutation.mjs';
function side() {
  return {
    implementation: 'i',
    scope: 's',
    environment: 'e',
    mutantSet: 'set',
    revisionMatched: true,
    baselinePassed: true,
    historyKnown: true,
    evidenceVerified: true,
    tests: ['t'],
    mutants: ['a', 'b', 'c'].map((id) => ({
      id,
      reason: 'r',
      results: [{ test: 't', status: 'FAIL', reason: 'r', reached: true }],
    })),
  };
}
test('reach loss, survival and missing stay distinct', () => {
  const head = side();
  head.mutants[0].results = [{ test: 't', status: 'PASS', reached: false }];
  head.mutants[1].results = [{ test: 't', status: 'PASS', reached: true }];
  head.mutants[2].results = [];
  const r = diagnose(side(), head);
  assert.deepEqual(
    r.rows.map((x) => x.head),
    ['NOT_REACHED', 'SURVIVED', 'UNKNOWN']
  );
  assert.deepEqual(r.lost, ['b']);
  assert.deepEqual(r.reachLost, ['a']);
  assert.equal(r.unknown, 'INVESTIGATE');
});
test('scope mismatch blocks all, contradictory cell blocks one', () => {
  const h = side();
  h.mutants[0].results[0].reached = false;
  assert.equal(diagnose(side(), h).comparable, 2);
  assert.throws(() => diagnose(side(), { ...h, environment: 'x' }));
});

test('one hit remains visible with unrelated non-reaching tests', () => {
  const h = side();
  h.tests.push('other');
  for (const m of h.mutants) m.results.push({ test: 'other', reached: false, status: 'PASS' });
  h.mutants[0].results[0].status = 'TIMEOUT';
  const r = diagnose(side(), h);
  assert.equal(r.comparable, 2);
  assert.deepEqual(
    r.rows.map((v) => v.head),
    ['UNKNOWN', 'KILLED', 'KILLED']
  );
  assert.deepEqual(r.lost, []);
});
test('reach loss includes formerly surviving mutants', () => {
  const base = side(),
    head = side();
  base.mutants[0].results = [{ test: 't', status: 'PASS', reached: true }];
  head.mutants[0].results = [{ test: 't', status: 'PASS', reached: false }];
  assert.deepEqual(diagnose(base, head).reachLost, ['a']);
});
