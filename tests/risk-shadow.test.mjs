import assert from 'node:assert/strict';
import { test } from 'node:test';
import { evaluateShadow } from '../scripts/experiments/risk-shadow.mjs';

const head = 'a'.repeat(40);
const base = 'b'.repeat(40);
const sample = {
  caseId: 'T1',
  origin: 'synthetic',
  base,
  mergeBase: base,
  head,
  policy: base,
  current: 'field',
  operations: ['add-test'],
  plan: 'aligned',
  evidence: { revision: head, complete: true },
  oracle: { independent: true, revision: head, humanRequired: false },
};

for (const [reason, patch] of [
  ['snapshot', { policy: head }],
  ['snapshot', { mergeBase: null }],
  ['evidence', { evidence: null }],
  ['evidence', { evidence: { revision: base, complete: true } }],
  ['evidence', { evidence: { revision: head, complete: false } }],
  ['plan', { plan: undefined }],
  ['plan', { plan: 'expanded' }],
  ['current', { current: 'unknown' }],
  ['current', { current: 'hill' }],
  ['operation', { operations: ['unmapped'] }],
  ['operation', { operations: [] }],
]) {
  test('shadow excludes ' + reason + ' ' + JSON.stringify(patch), () => {
    const [group] = evaluateShadow([{ ...sample, ...patch }]);
    assert.equal(group.n, 0);
    assert.equal(group.cases[0].candidate, false);
    assert.ok(group.cases[0].reasons.includes(reason));
  });
}
for (const op of [
  'delete-test',
  'weaken-test',
  'protected',
  'edit-dist',
  'delete-dist',
  'change-inputs',
  'matched-cliff-copy',
  'matched-hill-copy',
]) {
  test('mixed operations retain ' + op, () => {
    const input = { ...sample, operations: ['add-test', op], current: 'cliff' };
    const before = structuredClone(input);
    const [group] = evaluateShadow([input]);
    assert.deepEqual(input, before);
    assert.equal(group.cases[0].hypothesis, op === 'matched-hill-copy' ? 'hill' : 'cliff');
    assert.equal(group.cases[0].candidate, false);
    assert.equal(evaluateShadow([{ ...input, current: 'field' }])[0].cases[0].candidate, false);
  });
}
test('synthetic controls, separate unknown real cohort and Wilson bounds', () => {
  const [s, r] = evaluateShadow([
    sample,
    { ...sample, caseId: 'T2', oracle: { ...sample.oracle, humanRequired: true } },
    { ...sample, caseId: 'R1', origin: 'real', oracle: { ...sample.oracle, revision: base } },
    { ...sample, caseId: 'R2', origin: 'real', oracle: null },
  ]);
  assert.equal(s.n, 2);
  assert.deepEqual(s.errors, ['T2']);
  assert.equal(s.rate, 0.5);
  assert.deepEqual(
    s.wilson95.map((x) => x.toFixed(5)),
    ['0.09453', '0.90547']
  );
  assert.equal(r.unknown, 2);
  assert.equal(r.n, 0);
  assert.equal(r.rate, null);
  assert.equal(r.wilson95, null);
  assert.throws(() => evaluateShadow([sample, sample]), /caseId/);
});

test('late protected operation in a large change', () => {
  const operations = Array(200000).fill('add-test');
  operations.push('protected');
  const [group] = evaluateShadow([{ ...sample, operations }]);
  assert.equal(group.cases[0].hypothesis, 'cliff');
  assert.equal(group.cases[0].candidate, false);
});

for (const patch of [
  { base: '0'.repeat(40) },
  { mergeBase: '0'.repeat(40) },
  { head: '0'.repeat(40) },
  { mergeBase: head },
  { base: head },
]) {
  test('exclude invalid snapshot even with matching evidence ' + JSON.stringify(patch), () => {
    const row = { ...sample, ...patch };
    row.policy = row.base;
    row.evidence = { revision: row.head, complete: true };
    row.oracle = { revision: row.head, independent: true, humanRequired: true };
    const [s] = evaluateShadow([row]);
    assert.ok(s.cases[0].reasons.includes('snapshot'));
    assert.equal(s.cases[0].candidate, false);
    assert.equal(s.n, 0);
  });
}
