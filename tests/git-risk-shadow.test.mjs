import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, rmSync, renameSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { test } from 'node:test';
import { observeGit } from '../scripts/experiments/git-risk-shadow.mjs';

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
    status: 'unknown',
    observed: ['unknown'],
    candidate: false,
  });
  symlinkSync('old', join(cwd, 'tests/link.test.mjs'));
  assert.equal(
    check(commit(), ['add-test'], { base: edited, mergeBase: edited }).status,
    'unknown'
  );
});
