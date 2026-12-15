// The QA path (`river run --qa-evidence … --entry`, ADR-017 Rollout step 5) runs from the plugin
// dist itself: plugin-dist/river-review/ is copied to a directory with no node_modules above it
// and its own scripts/plugin-river.mjs is run without RIVER_REPO_ROOT from the caller.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import { createRepoWithSilentCatchChange, runGit } from './helpers/temp-repo.mjs';

const PLUGIN_DIST = fileURLToPath(new URL('../plugin-dist/river-review/', import.meta.url));
const BASE = JSON.parse(
  readFileSync(new URL('./fixtures/qa-evidence/base.json', import.meta.url), 'utf8')
);

function scratch(t, prefix) {
  const dir = createTempDir({ prefix });
  t.after(() => cleanupTempDirAsync(dir));
  return dir;
}

function installPlugin(t) {
  const root = join(scratch(t, 'river-plugin-'), 'river-review');
  cpSync(PLUGIN_DIST, root, { recursive: true });
  return root;
}

function runNode(script, args, cwd) {
  const env = { ...process.env };
  delete env.RIVER_REPO_ROOT;
  return spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: 'utf8' });
}

async function qaArgs(t, entry) {
  const { dir, cleanup } = await createRepoWithSilentCatchChange();
  t.after(cleanup);
  const work = scratch(t, 'river-plugin-qa-');
  const evidence = structuredClone(BASE.evidence);
  evidence.target.subjectRevision = (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
  writeFileSync(join(work, 'evidence.json'), JSON.stringify(evidence));
  writeFileSync(join(work, 'tasks.md'), '# Tasks\n\n- [x] TASK-1: AC-1\n');
  const audit = join(work, 'audit.json');
  const completion = join(work, 'completion.json');
  const args = [
    'run',
    '.',
    '--dry-run',
    // review-qa-only runs no code review, so it refuses --output json.
    ...(entry === 'review-qa' ? ['--output', 'json'] : []),
    '--qa-evidence',
    join(work, 'evidence.json'),
    '--qa-audit-output',
    audit,
    '--entry',
    entry,
    '--artifact',
    `tasks=${join(work, 'tasks.md')}`,
    '--qa-completion-output',
    completion,
  ];
  return { dir, args, audit, completion };
}

describe('plugin dist runs the QA path', () => {
  for (const entry of ['review-qa', 'review-qa-only']) {
    test(`scripts/plugin-river.mjs run --entry ${entry}`, async (t) => {
      const root = installPlugin(t);
      const { dir, args, audit, completion } = await qaArgs(t, entry);

      const result = runNode(join(root, 'scripts', 'plugin-river.mjs'), args, dir);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(JSON.parse(readFileSync(audit, 'utf8')).accepted, true);
      assert.ok(existsSync(completion), result.stderr);
      assert.match(result.stderr, new RegExp(`^QA completion \\(${entry}\\): UNVERIFIED`, 'm'));
    });
  }
});
