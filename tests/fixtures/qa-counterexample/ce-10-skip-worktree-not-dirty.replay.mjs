// CE-10 / INV-04 (X02 + P10): a tracked file whose content differs from HEAD is observed as a
// tracked change, so the audit sees a dirty tree. Here the file is marked skip-worktree.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { listTrackedChanges } = await importTarget('src/lib/git.mjs');

function repoWithChangedFile({ skipWorktree }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-ce-10-'));
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { stdio: 'ignore' });
  git('init', '-q');
  fs.writeFileSync(path.join(dir, 'f.txt'), 'committed\n');
  git('add', 'f.txt');
  git('-c', 'user.name=ce', '-c', 'user.email=ce@example.invalid', 'commit', '-q', '-m', 'init');
  if (skipWorktree) git('update-index', '--skip-worktree', 'f.txt');
  fs.writeFileSync(path.join(dir, 'f.txt'), 'changed\n');
  return dir;
}

test('INV-04: a changed tracked file is observed (control for the next test)', async () => {
  const dir = repoWithChangedFile({ skipWorktree: false });
  assert.deepEqual(await listTrackedChanges(dir), ['f.txt']);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('INV-04: a changed skip-worktree file is observed', async () => {
  const dir = repoWithChangedFile({ skipWorktree: true });
  const changes = await listTrackedChanges(dir);
  fs.rmSync(dir, { recursive: true, force: true });
  assert.ok(changes.length > 0, 'the changed file is not observed');
});
