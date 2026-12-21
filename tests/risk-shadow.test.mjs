import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

const nullSha = '0'.repeat(40);
for (const [name, patch] of [
  ['null base', { base: nullSha, policy: nullSha }],
  ['null merge base', { mergeBase: nullSha }],
  ['null head', { head: nullSha }],
  ['empty diff', { mergeBase: head }],
  ['identical endpoints with inconsistent merge base', { base: head, policy: head }],
]) {
  test(`exclude ${name} even with matching evidence and oracle`, () => {
    const revision = patch.head ?? head;
    const [report] = evaluateShadow([
      {
        ...sample,
        ...patch,
        evidence: { revision, complete: true },
        oracle: { independent: true, revision, humanRequired: true },
      },
    ]);
    assert.equal(report.cases[0].candidate, false);
    assert.deepEqual(report.cases[0].reasons, ['snapshot']);
    assert.equal(report.n, 0);
    assert.deepEqual(report.errors, []);
    assert.equal(report.rate, null);
    assert.equal(report.wilson95, null);
  });
}

test('real candidates require a nonempty three-dot diff in the trusted repository', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'rr-shadow-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env } }).trim();
  git('init', '-q', '--object-format=sha1');
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'core.hooksPath', '/dev/null');
  const commit = (value) => {
    writeFileSync(join(cwd, 'file'), value);
    git('add', 'file');
    git('commit', '-qm', 'fixture', '--allow-empty');
    return git('rev-parse', 'HEAD');
  };
  const start = commit('first');
  const empty = commit('first');
  const changed = commit('second');
  const reverted = commit('first');
  const row = (revision) => ({
    ...sample,
    origin: 'real',
    base: start,
    policy: start,
    mergeBase: start,
    head: revision,
    evidence: { revision, complete: true },
    oracle: { revision, independent: true, humanRequired: true },
  });
  const run = (input) => evaluateShadow([input], cwd)[1];
  assert.notEqual(start, empty);
  assert.equal(run(row(empty)).n, 0);
  assert.equal(run(row(reverted)).cases[0].candidate, false);
  assert.equal(run(row(changed)).n, 1);
  assert.equal(run({ ...row(changed), mergeBase: empty }).n, 0);
  assert.equal(run(row('f'.repeat(40))).n, 0);
  assert.equal(evaluateShadow([row(changed)])[1].n, 0);
  git('replace', empty, changed);
  assert.equal(run(row(empty)).n, 0);
});
