import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { choose, counterexamples, compare } from '../scripts/experiments/qa-ai/independence.mjs';

const input = { weights: [-2, -2, -2], constant: -4, pair: ['used', 'notice'] };
test('reject invalid invariants and proposals before scoring', () => {
  for (const bad of [
    { weights: [0, 0, 0], constant: 0 },
    { weights: [-2, -2, -1] },
    { constant: 2 },
    { weights: [1, 1, 1.2] },
    { pair: ['used', 'used'] },
    { pair: ['sum', 'notice'] },
  ]) {
    assert.throws(() => choose({ ...input, ...bad }));
  }
});
test('read overlap is not logical implication', () => {
  assert.deepEqual(choose(input), { overlap: ['used', 'monotone'], machine: ['ok', 'notice'] });
  const rows = [
    [0, 1, 1],
    [2, 0, 0],
  ];
  assert.deepEqual(counterexamples(), { used: rows, monotone: rows });
  const row = compare(input);
  assert.deepEqual(row.ai.missed, ['emptyOk', 'busyOk']);
  assert.deepEqual(row.machine.missed, []);
});
test('replay both independent proposals against the frozen synthetic benchmark', () => {
  const path = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/independence-report.mjs', import.meta.url)
  );
  const { trials } = JSON.parse(execFileSync(process.execPath, [path], { encoding: 'utf8' }));
  assert.equal(trials.length, 2);
  for (const row of trials) {
    assert.deepEqual(row.ai, row.machine);
    assert.equal(Object.keys(row.baseline.witnesses).length, 11);
    assert.equal(Object.keys(row.machine.witnesses).length, 15);
    assert.deepEqual(row.machine.gained, ['emptyOk', 'busyOk', 'dropNotice', 'doubleNotice']);
    assert.deepEqual(row.machine.lost, []);
  }
});
