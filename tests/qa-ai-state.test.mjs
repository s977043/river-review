import assert from 'node:assert/strict';
import { test } from 'node:test';
import { control, evaluate, mutants, oracle } from '../scripts/experiments/qa-ai/state.mjs';

test('all 364 event streams agree with the control and distinguish six mutations', () => {
  let words = [''];
  for (let i = 0; i < 5; i++) words = ['', ...words.flatMap((s) => [s + 'f', s + 'p', s + 'r'])];
  assert.equal(new Set(words).size, 364);
  for (const word of words) assert.equal(oracle(word), control(word));
  const signatures = [oracle, ...Object.values(mutants)].map((fn) => words.map(fn).join(''));
  assert.equal(new Set(signatures).size, 7);
});

test('invalid budgets and malformed probes fail; wrong answers receive no credit', () => {
  const probes = [
    ['fff', 'L'],
    ['', 'Z'],
    ['r', 'Z'],
    ['f', 'L'],
  ];
  assert.deepEqual(evaluate(probes), { hits: [], wrong: ['fff'] });
  assert.throws(() => evaluate(probes.slice(1)));
  for (const bad of ['f', 'ffffff', 'f\n', 1])
    assert.throws(() => evaluate([[bad, 'L'], ...probes.slice(1)]));
  assert.deepEqual(evaluate([['fff', 'H'], ...probes.slice(1)]).hits, ['collapse', 'exactTwo']);
});
