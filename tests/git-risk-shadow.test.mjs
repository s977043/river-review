import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  readFileSync,
  mkdirSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
  renameSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { test } from 'node:test';
import { classifyPath, observeGit } from '../scripts/experiments/git-risk-shadow.mjs';

import { evaluateShadow } from '../scripts/experiments/risk-shadow.mjs';
test('compare committed changes, never the working tree or base-only files', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'tier-git-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'user.name=Fixture',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'core.hooksPath=/dev/null',
        ...args,
      ],
      { cwd, encoding: 'utf8' }
    ).trim();
  const put = (name, value = 'demo') => {
    const path = join(cwd, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
  };
  const commit = () => {
    git('add', '-A');
    git('commit', '-qm', 'fixture');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q', '-b', 'main');
  put('tests/old.test.mjs');
  const mergeBase = commit();
  put('base-only');
  const base = commit();
  git('switch', '-q', '-c', 'topic', mergeBase);
  const check = (head, operations = ['add-test'], patch = {}) =>
    observeGit(cwd, {
      caseId: 'C1',
      origin: 'synthetic',
      base,
      head,
      mergeBase,
      policy: patch.base ?? base,
      current: 'field',
      plan: 'aligned',
      operations,
      evidence: { revision: head, complete: true },
      ...patch,
    });
  put('tests/a\nb.test.mjs');
  const added = commit();
  put('scripts/build-plugin-dist.mjs');
  assert.deepEqual(check(added), { status: 'match', observed: ['add-test'], candidate: true });
  assert.equal(check(added, ['add-test'], { origin: 'real' }).candidate, true);
  assert.equal(check(added, ['delete-test']).status, 'mismatch');
  assert.equal(check(added, ['add-test'], { current: 'cliff' }).candidate, false);
  assert.equal(check(added, ['add-test'], { mergeBase: base }).status, 'unknown');
  assert.equal(check('f'.repeat(40)).status, 'unavailable');
  const mixed = commit();
  assert.deepEqual(check(mixed), {
    status: 'mismatch',
    observed: ['add-test', 'protected'],
    candidate: false,
  });
  assert.equal(check(mixed, ['protected', 'add-test']).candidate, false);
  renameSync(join(cwd, 'tests/old.test.mjs'), join(cwd, 'tests/new.test.mjs'));
  const renamed = commit();
  assert.deepEqual(check(renamed).observed, ['add-test', 'delete-test', 'protected']);
  put('plugin-dist/file');
  const generated = commit();
  assert.ok(check(generated).observed.includes('edit-dist'));
  rmSync(join(cwd, 'plugin-dist/file'));
  const deleted = commit();
  assert.deepEqual(check(deleted, ['delete-dist'], { base: generated, mergeBase: generated }), {
    status: 'match',
    observed: ['delete-dist'],
    candidate: false,
  });
  put('tests/new.test.mjs', 'modified');
  const edited = commit();
  assert.deepEqual(check(edited, ['add-test'], { base: deleted, mergeBase: deleted }), {
    status: 'mismatch',
    observed: ['edit-test'],
    candidate: false,
  });
  assert.deepEqual(check(edited, ['edit-test'], { base: deleted, mergeBase: deleted }), {
    status: 'match',
    observed: ['edit-test'],
    candidate: false,
  });
  symlinkSync('old', join(cwd, 'tests/link.test.mjs'));
  assert.equal(
    check(commit(), ['add-test'], { base: edited, mergeBase: edited }).status,
    'unknown'
  );
});

// Public calibration set only. GitHub compare metadata, not review-time
// snapshots. File modes were not collected. No risk or defect ground truth.
test('nine calibration PRs: structural labels against frozen GitHub path/status', () => {
  const examples = JSON.parse(
    readFileSync(new URL('./fixtures/git-operation-control.json', import.meta.url), 'utf8')
  );
  assert.deepEqual(
    examples.map((x) => x.pr),
    [2518, 2339, 2428, 2678, 2435, 2561, 2863, 2602, 2290]
  );
  const rows = [];
  let total = 0,
    classified = 0;
  for (const { pr, base, head, files } of examples) {
    const operations = [];
    for (const [status, path, category] of files) {
      assert.ok(['added', 'modified'].includes(status));
      const op = classifyPath(status === 'added' ? 'A' : 'M', path);
      const expected =
        category === 'other' ? 'unknown' : (status === 'added' ? 'add-' : 'edit-') + category;
      assert.equal(op, expected, path);
      operations.push(op);
      total++;
      if (op !== 'unknown') classified++;
    }
    // Overly permissive synthetic context isolates the operations check.
    rows.push({
      caseId: String(pr),
      origin: 'synthetic',
      base,
      head,
      mergeBase: base,
      policy: base,
      current: 'field',
      plan: 'aligned',
      operations,
      evidence: { revision: head, complete: true },
    });
  }
  const [group] = evaluateShadow(rows);
  for (const row of group.cases) {
    assert.equal(row.candidate, false);
    assert.deepEqual(row.reasons, ['operation', 'hypothesis']);
  }
  assert.deepEqual([total, classified], [58, 57]);
  assert.equal(classifyPath('D', 'src/file.mjs'), 'unknown');
  assert.equal(classifyPath('M', 'scripts/build-plugin-dist.mjs'), 'protected');
});
