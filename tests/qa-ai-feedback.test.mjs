import { evaluatePair } from '../scripts/experiments/qa-ai/feedback-score.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { inspect, prompt } from '../scripts/experiments/qa-ai/feedback.mjs';

test('structural feedback never corrects or discloses expected states', () => {
  const draft = [
    ['u', 0],
    ['du', 0],
    ['', 0],
    ['u u', 0],
  ];
  const before = structuredClone(draft);
  const issues = [
    'row 2 repeats final transition of row 1',
    'row 3 no final transition',
    'row 4 invalid alphabet or length',
  ];
  assert.deepEqual(inspect(draft), issues);
  assert.deepEqual(inspect(draft.map(([word]) => [word, 1])), issues);
  assert.equal(prompt(draft, true), prompt(draft, false) + ' Checker: ' + JSON.stringify(issues));
  assert.deepEqual(draft, before);
});
test('invalid structure and identical inputs are diagnosed separately', () => {
  assert.deepEqual(inspect(null), ['expected four rows']);
  assert.deepEqual(inspect([null, ['u', 9], ['u', 1], ['zzzzzz', 0]]), [
    'row 1 invalid pair',
    'row 2 invalid output format',
    'row 3 repeats input of row 2',
    'row 3 repeats final transition of row 2',
    'row 4 invalid alphabet or length',
  ]);
});
test('paired replay keeps the original missing score and measures repairs separately', () => {
  const file = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/feedback-report.mjs', import.meta.url)
  );
  const results = JSON.parse(execFileSync(process.execPath, [file], { encoding: 'utf8' }));
  assert.equal(results[0].draft.unmeasured, 'invalid probe');
  assert.equal(results[1].draft.ends.length, 3);
  for (const row of results) {
    assert.equal(row.paired, true);
    assert.equal(row.draft.complete, false);
    for (const arm of [row.A, row.B]) {
      assert.equal(arm.complete, true);
      assert.equal(arm.ends.length, 4);
      assert.deepEqual(arm.wrong, []);
    }
    assert.deepEqual(row.gained, []);
  }

  const first = ['0u', '0z', '1u', '1z', '2d', '2z'];
  assert.deepEqual(results[0].A.killed, first);
  assert.deepEqual(results[0].B.killed, first);
  assert.deepEqual(results[1].A.killed, ['0d', '0u', '0z', '1d', '1u', '1z', '2d', '2z']);
  assert.deepEqual(results[1].B.killed, ['0d', '0u', '1d', '1u', '1z', '2d']);
  assert.deepEqual(
    results.map((r) => r.lost),
    [[], ['0z', '2z']]
  );
});

test('an invalid revision leaves the valid arm intact and prevents paired scoring', () => {
  const A = [
    ['d', 0],
    ['u', 1],
    ['z', 0],
    ['uu', 2],
  ];
  const B = [['d d', 0], ...A.slice(1)];
  const result = evaluatePair(A, { A, B });
  assert.equal(result.paired, false);
  assert.equal(result.A.complete, true);
  assert.equal(result.B.unmeasured, 'invalid probe');
  for (const field of ['gained', 'lost', 'missed']) assert.ok(!(field in result));
});
