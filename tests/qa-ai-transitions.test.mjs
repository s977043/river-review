import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  control,
  edges,
  score,
  trace,
  compare,
} from '../scripts/experiments/qa-ai/transitions.mjs';

test('364 streams separate the clean machine and all nine edge faults', () => {
  let words = [''];
  for (let i = 0; i < 5; i++) words = ['', ...words.flatMap((w) => [w + 's', w + 'c', w + 'r'])];
  assert.equal(new Set(words).size, 364);
  assert.equal(edges.length, 9);
  for (const word of words) assert.equal(trace(word).state, control(word));
  const signatures = ['', ...edges].map((fault) =>
    words.map((w) => trace(w, fault).state).join('')
  );
  assert.equal(new Set(signatures).size, 10);
});

test('a visited edge masked by a reset earns no kill; wrong expectations earn none', () => {
  const probes = [
    ['sr', 'I'],
    ['', 'I'],
    ['r', 'I'],
    ['rr', 'I'],
  ];
  const a = score(probes);
  assert.ok(a.visited.includes('Is'));
  assert.ok(!a.killed.includes('Is'));
  const b = [['s', 'P'], ...probes.slice(1)];
  assert.deepEqual(compare({ A: probes, B: b }).gained, ['Is']);
  assert.deepEqual(compare({ A: b, B: probes }).lost, ['Is']);
  const invalid = score([['s', 'D'], ...probes.slice(1)]);
  assert.deepEqual(invalid.wrong, ['s']);
  assert.ok(!invalid.killed.includes('Is'));
  assert.throws(() => compare({ A: b }));
  for (const word of ['r', 's\n', 'cccccc', null])
    assert.throws(() => score([[word, 'I'], ...b.slice(1)]));
});

test('saved trial preserves both the observed coverage and the detected differences', () => {
  const pairs = JSON.parse(
    readFileSync(
      new URL('../scripts/experiments/qa-ai/transitions-responses.json', import.meta.url),
      'utf8'
    )
  );
  const rows = pairs.flatMap(({ A, B }) => [score(A), score(B)]);
  assert.deepEqual(
    rows.map((r) => [r.visited.length, r.killed, r.wrong]),
    [
      [8, ['Dr', 'Is', 'Pc'], []],
      [9, ['Dr', 'Pc'], []],
      [9, ['Dc', 'Ir', 'Is', 'Pc', 'Ps'], []],
      [9, ['Dc', 'Dr', 'Ds', 'Pc', 'Pr'], []],
    ]
  );
});
