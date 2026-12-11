// /river-review:qa (commands/qa.md) runs the JUnit converter bundled into the plugin dist
// (scripts/build-plugin-dist.mjs PLUGIN_BUNDLES), then the QA path through plugin-river.mjs.
// The plugin dist is copied to a directory with no node_modules above it, as an install is.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { main } from '../scripts/qa-evidence-from-junit.mjs';
import { checkQaEvidence, determineAcPopulation } from '../src/lib/qa-evidence.mjs';
import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import { createRepoWithSilentCatchChange, runGit } from './helpers/temp-repo.mjs';

const PLUGIN_DIST = fileURLToPath(new URL('../plugin-dist/river-review/', import.meta.url));
const NODE_TEST_JUNIT = fileURLToPath(
  new URL('./fixtures/qa-evidence-junit/node-test.xml', import.meta.url)
);

function scratch(t, prefix) {
  const dir = createTempDir({ prefix });
  t.after(() => cleanupTempDirAsync(dir));
  return dir;
}

function runNode(script, args, cwd) {
  const env = { ...process.env };
  delete env.RIVER_REPO_ROOT;
  return spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: 'utf8' });
}

test('the bundled converter writes --command and --exit-code to the attempt', (t) => {
  const work = scratch(t, 'river-plugin-qa-');
  const map = join(work, 'map.json');
  writeFileSync(map, JSON.stringify({ 'AC-1': ['login > accepts valid password'] }));
  const command = 'node --test "a b" $(echo x)';

  const converted = runNode(
    join(PLUGIN_DIST, 'bundles', 'qa-evidence-from-junit', 'index.mjs'),
    [
      '--map',
      map,
      '--junit',
      NODE_TEST_JUNIT,
      '--artifact-root',
      'artifacts',
      '--artifact-path',
      'node-test.xml',
      '--repository',
      'owner/name',
      '--revision',
      'a'.repeat(40),
      '--started-at',
      '2026-12-11T01:02:03Z',
      `--command=${command}`,
      '--exit-code=1',
    ],
    work
  );

  assert.equal(converted.status, 0, converted.stderr);
  const [attempt] = JSON.parse(converted.stdout).verification[0].attempts;
  assert.equal(attempt.command, command);
  assert.equal(attempt.exitCode, 1);
});

test('the bundled converter builds evidence that the plugin QA path accepts', async (t) => {
  const root = join(scratch(t, 'river-plugin-'), 'river-review');
  cpSync(PLUGIN_DIST, root, { recursive: true });
  const { dir, cleanup } = await createRepoWithSilentCatchChange();
  t.after(cleanup);
  const revision = (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
  const work = scratch(t, 'river-plugin-qa-');
  const map = join(work, 'map.json');
  writeFileSync(map, JSON.stringify({ 'AC-1': ['login > accepts valid password'] }));
  writeFileSync(join(work, 'tasks.md'), '# Tasks\n\n- [x] TASK-1: AC-1\n');
  const args = [
    '--map',
    map,
    '--junit',
    NODE_TEST_JUNIT,
    '--artifact-root',
    'artifacts',
    '--artifact-path',
    'node-test.xml',
    '--repository',
    'owner/name',
    '--revision',
    revision,
    '--started-at',
    '2026-12-11T01:02:03Z',
  ];
  const evidence = join(work, 'qa-evidence.json');

  const converted = runNode(
    join(root, 'bundles', 'qa-evidence-from-junit', 'index.mjs'),
    [...args, '--output', evidence],
    dir
  );

  assert.equal(converted.status, 0, converted.stderr);
  const written = readFileSync(evidence, 'utf8');
  const out = [];
  assert.equal(main(args, { stdout: (text) => out.push(text), stderr: () => {} }), 0);
  assert.equal(
    written,
    out.join(''),
    'the bundle writes what scripts/qa-evidence-from-junit.mjs writes'
  );
  const parsed = JSON.parse(written);
  assert.equal(parsed.verification[0].status, 'PASS');
  const checked = checkQaEvidence(written, { population: determineAcPopulation(null) });
  assert.equal(checked.accepted, true, JSON.stringify(checked.violations));

  const audit = join(work, 'qa-audit.json');
  const run = runNode(
    join(root, 'scripts', 'plugin-river.mjs'),
    [
      'run',
      '.',
      '--dry-run',
      '--qa-evidence',
      evidence,
      '--qa-audit-output',
      audit,
      '--entry',
      'review-qa-only',
      '--artifact',
      `tasks=${join(work, 'tasks.md')}`,
      '--qa-completion-output',
      join(work, 'qa-completion.json'),
    ],
    dir
  );

  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(readFileSync(audit, 'utf8')).accepted, true);
  assert.match(run.stderr, /^QA completion \(review-qa-only\): /m);
});
