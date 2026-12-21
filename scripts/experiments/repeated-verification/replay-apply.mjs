// Trusted local repository only. Use a disposable index; never update the worktree.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { snapshotId, verifyPackets } from './replay-check.mjs';

export function applyPackets(cwd, snapshot, patches) {
  snapshotId(snapshot);
  if (patches.length !== 4) throw new Error('expected four patches');
  const dir = mkdtempSync(join(tmpdir(), 'rr-replay-'));
  try {
    const env = {
      PATH: process.env.PATH,
      GIT_NO_LAZY_FETCH: '1',
      GIT_NO_REPLACE_OBJECTS: '1',
      GIT_INDEX_FILE: join(dir, 'index'),
    };
    const git = (args, input) =>
      execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], {
        cwd,
        env,
        input,
        timeout: 15000,
        encoding: 'utf8',
      }).trim();
    const bases = git(['merge-base', '--all', snapshot.base, snapshot.head]);
    if (bases !== snapshot.mergeBase) throw new Error('unexpected merge base');
    const tree = (rev) => git(['rev-parse', rev + '^{tree}']);
    const startTree = tree(bases);
    const endTree = tree(snapshot.head);
    const receipts = ['git', 'git-u0', 'unified', 'manual'].map((route, i) => {
      const bytes = patches[i];
      if (!Buffer.isBuffer(bytes)) throw new Error('expected patch bytes');
      git(['read-tree', startTree]);
      git(
        [
          'apply',
          '--cached',
          '--whitespace=nowarn',
          ...(route === 'git-u0' ? ['--unidiff-zero'] : []),
          '-',
        ],
        bytes
      );
      if (git(['write-tree']) !== endTree) throw new Error('unexpected patched tree');
      return {
        route,
        digest: createHash('sha256').update(bytes).digest('hex'),
        startTree,
        endTree,
      };
    });
    verifyPackets(snapshot, receipts);
    return receipts;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
