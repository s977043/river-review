import assert from 'node:assert/strict';
import test from 'node:test';
import { isDeepStrictEqual } from 'node:util';

// #3195 合成データのみ。表示用の絞り込みを判定に渡さない。
const high = ['AC-2', 'source-a', 'proof-3', 'high'];
const low = ['AC-3', 'source-b', 'proof-4', 'low'];
const reference = {
  scorer: 'review-synthetic',
  revision: 'a'.repeat(40),
  threshold: 90,
  required: ['scope', 'proof'],
  findings: [high, high, low],
  complete: true,
  decision: 'BLOCK',
};

function normalize(row) {
  return {
    ...row,
    required: [...row.required].sort(),
    findings: row.findings.map((item) => JSON.stringify(item)).sort(),
  };
}

function observe(row) {
  if (!Array.isArray(row?.required) || !Array.isArray(row?.findings)) return 'HOLD';
  return isDeepStrictEqual(normalize(row), normalize(reference)) ? 'MATCH' : 'HOLD';
}

const cases = [
  ['unchanged', {}, 'MATCH'],
  ['reordered', { required: ['proof', 'scope'], findings: [low, high, high] }, 'MATCH'],
  ['scorer', { scorer: 'alternate' }, 'HOLD'],
  ['mutable', { revision: 'main' }, 'HOLD'],
  ['threshold', { threshold: 89 }, 'HOLD'],
  ['missing check', { required: ['scope'] }, 'HOLD'],
  ['missing evidence', { findings: null }, 'HOLD'],
  ['multiplicity', { findings: [high, low, low] }, 'HOLD'],
  ['outside diff', { findings: [low] }, 'HOLD'],
  ['severity', { findings: [high, [...high.slice(0, 3), 'low'], low] }, 'HOLD'],
  ['partial', { complete: false }, 'HOLD'],
  ['unrecognized', { override: true }, 'HOLD'],
  ['decision', { decision: 'PASS' }, 'HOLD'],
];

for (const [name, patch, expected] of cases) {
  test(name, () => {
    const row = structuredClone({ ...reference, ...patch });
    const before = structuredClone([reference, row]);
    assert.equal(observe(row), expected);
    assert.deepEqual([reference, row], before);
  });
}
