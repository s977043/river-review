import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fixtures, prompt } from '../scripts/experiments/qa-ai/fixtures.mjs';
import { compare, score } from '../scripts/experiments/qa-ai/score.mjs';

function* words(alphabet, prefix = '') {
  yield prefix;
  if (prefix.length < 4) {
    for (const c of alphabet) yield* words(alphabet, prefix + c);
  }
}

test('all clean outputs agree and each mutation has a witness', () => {
  assert.equal(fixtures.length, 3);
  for (const { alphabet, oracle, control, variants } of fixtures) {
    const inputs = [...words(alphabet)];
    assert.equal(inputs.length, alphabet.length === 3 ? 121 : 341);
    for (const input of inputs) assert.equal(control(input), oracle(input));
    assert.equal(Object.keys(variants).length, 3);
    for (const mutant of Object.values(variants)) {
      assert.ok(inputs.some((input) => mutant(input) !== oracle(input)));
    }
  }
});

const simple = {
  C: [
    ['', 'd'],
    ['d', 'd'],
  ],
  P: [
    ['', 'A'],
    ['q', 'R'],
  ],
  J: [
    ['', '0'],
    ['a', '1'],
  ],
};
const strong = {
  C: [
    ['qtqd', 'td'],
    ['td', 'td'],
  ],
  P: [
    ['aqqb', 'R'],
    ['bqa', 'R'],
  ],
  J: [
    ['aabA', '2'],
    ['aa', '1'],
  ],
};

test('count distinct kills, losses and common misses', () => {
  assert.equal(compare({ plain: simple, guided: strong }).gained.length, 9);
  assert.equal(compare({ plain: strong, guided: simple }).lost.length, 9);
  assert.equal(compare({ plain: simple, guided: simple }).missedByBoth.length, 9);
  assert.equal(score(strong).redundant.length, 3);
});

test('a wrong expectation cannot earn credit', () => {
  const result = score({
    ...simple,
    P: [
      ['aqqb', 'A'],
      ['q', 'R'],
    ],
  });
  assert.deepEqual(result.wrong, [['P', 'aqqb']]);
  assert.deepEqual(result.hits, []);
});

test('reject missing, malformed, repeated or over-budget probes', () => {
  for (const C of [
    null,
    [],
    [
      ['a', 'a'],
      ['', 'd'],
    ],
    [
      ['ddddd', 'd'],
      ['', 'd'],
    ],
    [...simple.C, ['t', 't']],
    [simple.C[0], simple.C[0]],
    [
      ['', 1],
      ['t', 't'],
    ],
  ]) {
    assert.throws(() => score({ ...simple, C }));
  }
  assert.throws(() => compare({ plain: simple }));
  assert.throws(() => score({ ...simple, extra: [] }));
});

test('only the search instruction changes', () => {
  const lines = (arm) => prompt(arm).split('\n').slice(0, -1);
  assert.deepEqual(lines('plain'), lines('guided'));
  assert.notEqual(prompt('plain'), prompt('guided'));
  assert.throws(() => prompt('unknown'));
});
