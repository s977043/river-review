import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classifyEffect } from '../scripts/experiments/qa-audit-mutation-eval.mjs';

// Shadow only. Keep every change even when classifyEffect reports just the first.
function reasons(summary) {
  if (typeof summary?.accepted !== 'boolean' || !Array.isArray(summary.criteria)) {
    throw new Error('incomplete observation');
  }
  const result = new Set();
  const ids = new Set();
  function collect(scope, id, codes) {
    if (!Array.isArray(codes)) throw new Error('missing reasons');
    for (const code of codes) {
      if (typeof code !== 'string' || !code.trim()) throw new Error('invalid reason');
      result.add(JSON.stringify([scope, id, code]));
    }
  }
  collect('reject', null, summary.rejectReasons);
  collect('global', null, summary.globalReasonCodes);
  for (const { acId, reasonCodes } of summary.criteria) {
    if (typeof acId !== 'string' || !acId.trim() || ids.has(acId)) throw new Error('invalid AC');
    ids.add(acId);
    collect('criterion', acId, reasonCodes);
  }
  return { ids, result };
}

function changes(before, after) {
  const a = reasons(before);
  const b = reasons(after);
  assert.deepEqual(a.ids, b.ids, 'AC population changed');
  const minus = (x, y) =>
    [...x]
      .filter((key) => !y.has(key))
      .sort()
      .map((key) => JSON.parse(key));
  return { lost: minus(a.result, b.result), added: minus(b.result, a.result) };
}

const base = {
  accepted: true,
  rejectReasons: [],
  globalReasonCodes: [],
  criteria: [
    { acId: 'A', verified: false, reasonCodes: ['missing', 'stale'] },
    { acId: 'B', verified: false, reasonCodes: [] },
  ],
  completion: { state: 'UNVERIFIED', outcome: null },
  projection: null,
};

test('replay retains simultaneous changes across scopes, including a reassigned reason', () => {
  const next = structuredClone(base);
  next.accepted = false;
  next.rejectReasons.push('invalid');
  next.globalReasonCodes.push('stale');
  next.criteria[0].reasonCodes = [];
  next.criteria[1].reasonCodes.push('missing');
  assert.equal(classifyEffect(base, next), 'acceptance-change');
  const expected = {
    lost: [
      ['criterion', 'A', 'missing'],
      ['criterion', 'A', 'stale'],
    ],
    added: [
      ['criterion', 'B', 'missing'],
      ['global', null, 'stale'],
      ['reject', null, 'invalid'],
    ],
  };
  for (const copy of [next, JSON.parse(JSON.stringify(next))]) {
    assert.deepEqual(changes(base, copy), expected);
  }
});

test('order is irrelevant and missing observations cannot masquerade as a clean replay', () => {
  const next = structuredClone(base);
  next.criteria[0].reasonCodes.reverse();
  next.criteria.reverse();
  assert.deepEqual(changes(base, next), { lost: [], added: [] });
  assert.throws(() => changes(base, null), /incomplete/);
  assert.throws(() => changes(base, { ...base, criteria: [] }), /population/);
  next.criteria[0].reasonCodes = null;
  assert.throws(() => changes(base, next), /missing reasons/);
});

// The grader identity comes from the harness, never from the candidate summary.
function compareGraders(expected, observed) {
  assert.deepEqual(new Set(Object.keys(observed)), new Set(Object.keys(expected)), 'grader set');
  const diffs = {};
  for (const id of Object.keys(expected)) {
    const delta = changes(expected[id], observed[id]);
    if (delta.lost.length || delta.added.length) diffs[id] = delta;
  }
  return diffs;
}

test('negative controls distinguish wrong grader, extra reason and a false all-pass', () => {
  const clean = structuredClone(base);
  clean.criteria[0] = { acId: 'A', verified: true, reasonCodes: [] };
  clean.criteria[1].verified = true;
  const expected = { execution: base, independence: clean };
  const codes = [
    ['criterion', 'A', 'missing'],
    ['criterion', 'A', 'stale'],
  ];
  const loss = { lost: codes, added: [] };
  const extra = { lost: [], added: codes };
  assert.deepEqual(compareGraders(expected, structuredClone(expected)), {});
  assert.deepEqual(compareGraders(expected, { execution: clean, independence: base }), {
    execution: loss,
    independence: extra,
  });
  assert.deepEqual(compareGraders(expected, { execution: clean, independence: clean }), {
    execution: loss,
  });
  assert.deepEqual(compareGraders(expected, { execution: base, independence: base }), {
    independence: extra,
  });
  assert.throws(() => compareGraders(expected, { execution: base }), /grader set/);
});
