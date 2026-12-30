import test from 'node:test';
import assert from 'node:assert/strict';
import { compareMutations } from './mutation.mjs';

function fixture(tests, kills) {
  return {
    implementation: 'impl1',
    environment: 'env1',
    scope: 'scope1',
    mutantSet: 'set1',
    revisionMatched: true,
    baselinePassed: true,
    historyKnown: true,
    evidenceVerified: true,
    tests,
    mutants: ['m1', 'm2'].map((id) => ({
      id,
      reason: 'r1',
      results: tests.map((t) =>
        kills[id]?.includes(t)
          ? { reached: true, test: t, status: 'FAIL', reason: 'r1' }
          : { reached: true, test: t, status: 'PASS' }
      ),
    })),
  };
}

test('individual removals preserve protection but combined removal loses it', () => {
  const base = fixture(['a', 'b', 'c'], { m1: ['a', 'b'] });
  for (const t of ['a', 'b']) {
    const result = compareMutations(base, fixture([t, 'c'], { m1: [t] }));
    assert.deepEqual(result.lost, []);
    assert.deepEqual(result.baseUnique, { a: [], b: [], c: [] });
    assert.deepEqual(result.headUnique[t], ['m1']);
    assert.equal(Object.hasOwn(result, 'safeToDelete'), false);
  }
  assert.deepEqual(compareMutations(base, fixture(['c'], {})).lost, ['m1']);
});

test('equal counts preserve different mutant identities', () => {
  const base = fixture(['a'], { m1: ['a'] });
  const head = fixture(['a'], { m2: ['a'] });
  head.mutants.reverse();
  assert.deepEqual(compareMutations(base, head), {
    lost: ['m1'],
    gained: ['m2'],
    baseUnique: { a: ['m1'] },
    headUnique: { a: ['m2'] },
  });
});

test('incomparable evidence never yields a comparison or echoes input', () => {
  const base = fixture(['a'], { m1: ['a'] });
  for (const patch of [
    ...['revisionMatched', 'historyKnown', 'baselinePassed', 'evidenceVerified'].map((k) => ({
      [k]: false,
    })),
    ...['implementation', 'environment', 'scope', 'mutantSet'].map((k) => ({ [k]: 'other' })),
    { tests: ['a', 'a'] },
    { tests: ['a', 'b'] },
    { tests: ['../private'] },
    { mutants: [] },
    { mutants: [base.mutants[0], base.mutants[0]] },
  ])
    assert.throws(() => compareMutations(base, { ...base, ...patch }), /^Error: INVESTIGATE$/);
  for (const patch of [
    { reason: 'wrong' },
    { status: 'TIMEOUT' },
    { status: 'UNREACHED' },
    { status: 'CRASH' },
    { test: 'b' },
  ]) {
    const head = structuredClone(base);
    Object.assign(head.mutants[0].results[0], patch);
    assert.throws(() => compareMutations(base, head), /^Error: INVESTIGATE$/);
  }
});
