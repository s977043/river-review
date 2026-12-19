import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { freeze } from '../scripts/experiments/repeated-verification/reserve-cases.mjs';
import { prepareBlind } from '../scripts/experiments/repeated-verification/blind-oracle.mjs';
const hash = (x) => createHash('sha256').update(x).digest('hex');
const bytes = freeze(
  Array.from({ length: 40 }, (_, i) => ({
    pr: 10000 + i,
    head: hash('h' + i).slice(0, 40),
    merge: hash('m' + i).slice(0, 40),
    mergedAt: '2026-10-15T01:00:00Z',
  })),
  '1'.repeat(64)
);
const snapshot = {
  caseId: 'C101',
  pr: 101,
  base: 'a'.repeat(40),
  head: 'b'.repeat(40),
  mergeBase: 'c'.repeat(40),
  reviewAt: '2026-10-01T00:00:00Z',
  spec: hash('policy'),
  diffDigest: hash('patch'),
};
const options = {
  bytes,
  pin: hash(bytes),
  snapshot,
  origin: 'synthetic',
  reviewers: ['one', 'two'],
  diff: 'patch',
  specification: 'policy',
  checks: { event: true, policy: true, noLeakage: true, rootSeparation: true },
};
const vote = (t) => ({
  ticket: t.ticket,
  independent: true,
  rationale: 'observed',
  humanRequired: true,
  defect: false,
});
test('blind assignment and two distinct axes', () => {
  const a = prepareBlind(options);
  const [x, y] = a.tasks;
  assert.deepEqual(Object.keys(x), ['ticket', 'diff', 'specification']);
  assert.notEqual(x.ticket, y.ticket);
  a.submit('one', vote(x));
  assert.deepEqual(a.result().votes, []);
  a.submit('two', vote(y));
  const r = a.result();
  assert.equal(r.status, 'agreement');
  assert.equal(r.votes[0].defect, false);
  assert.equal(r.votes[1].humanRequired, true);
});
test('missing, disputed or uncertain labels remain unknown', () => {
  for (const change of [
    { defect: true },
    { humanRequired: false },
    { defect: null },
    { humanRequired: null },
  ]) {
    const a = prepareBlind(options);
    a.submit('one', vote(a.tasks[0]));
    a.submit('two', { ...vote(a.tasks[1]), ...change });
    assert.equal(a.result().status, 'unknown');
    assert.deepEqual(a.result().votes, []);
  }
});
test('wrong actor, reused ticket, duplicate vote and empty reasons fail', () => {
  const a = prepareBlind(options),
    v = vote(a.tasks[0]);
  assert.throws(() => a.submit('two', v));
  assert.throws(() => prepareBlind(options).submit('one', v));
  assert.throws(() => a.submit('one', { ...v, rationale: ' ' }));
  a.submit('one', v);
  assert.throws(() => a.submit('one', v));
});
test('no reserved PR, revision or calibration disguised as synthetic', () => {
  const c = JSON.parse(bytes).split.reserved[0];
  for (const change of [{ pr: c.pr }, { head: c.head }, { caseId: 'C1' }, { pr: 2518 }])
    assert.throws(() => prepareBlind({ ...options, snapshot: { ...snapshot, ...change } }));
});
test('fails closed on absent evidence, tampering and duplicate identities', () => {
  for (const change of [
    { pin: '' },
    { origin: 'real' },
    { diff: 'other' },
    { specification: 'other' },
    { checks: {} },
    { reviewers: ['one', 'one'] },
  ])
    assert.throws(() => prepareBlind({ ...options, ...change }));
});
test('reject reserved ancestry and keep real-shaped controls out of synthetic voting', () => {
  const c = JSON.parse(bytes).split.reserved[0];
  for (const change of [{ base: c.head }, { mergeBase: c.merge }])
    assert.throws(() => prepareBlind({ ...options, snapshot: { ...snapshot, ...change } }));
  const a = prepareBlind({
    ...options,
    origin: 'real',
    snapshot: { ...snapshot, caseId: 'C1', pr: 2518, spec: hash('policy\n') },
    specification: 'policy\n',
  });
  a.submit('one', vote(a.tasks[0]));
  a.submit('two', vote(a.tasks[1]));
  assert.deepEqual(a.result().votes, []);
  assert.equal(a.result().candidate.defect, false);
});

test('combined checkout: synthetic agreement and disagreement through replay shadow', async (t) => {
  const modulePath = new URL(
    '../scripts/experiments/repeated-verification/replay-shadow.mjs',
    import.meta.url
  );
  const { existsSync } = await import('node:fs');
  if (!existsSync(modulePath)) return t.skip('requires #3106');
  const { calibrationRows } = await import(modulePath.href);
  for (const agree of [true, false]) {
    const a = prepareBlind(options);
    a.submit('one', vote(a.tasks[0]));
    a.submit('two', { ...vote(a.tasks[1]), humanRequired: agree });
    const result = a.result();
    const [row] = calibrationRows(
      [
        {
          origin: result.origin,
          snapshot,
          split: 'calibration',
          rootCauseId: 'control',
          observation: { snapshotId: result.snapshotId },
          votes: result.votes,
        },
      ],
      [{ pr: 102, caseId: 'C102', rootCauseId: 'other' }]
    );
    assert.equal(row.oracle.humanRequired, agree ? true : undefined);
    assert.equal(row.oracle.defect, agree ? false : undefined);
  }
});
test('positive votes require the same independently cited locations', () => {
  for (const [ids, status] of [
    [[], 'unknown'],
    [['b'], 'unknown'],
    [['a'], 'agreement'],
  ]) {
    const a = prepareBlind(options);
    a.submit('one', { ...vote(a.tasks[0]), defect: true, evidenceIds: ['a'] });
    a.submit('two', { ...vote(a.tasks[1]), defect: true, evidenceIds: ids });
    assert.equal(a.result().status, status);
  }
});

test('reject null revisions before assigning any blind task', () => {
  for (const key of ['base', 'head', 'mergeBase']) {
    const invalid = { ...snapshot, [key]: '0'.repeat(40) };
    assert.throws(() => prepareBlind({ ...options, snapshot: invalid }), /null revision/);
  }
});
