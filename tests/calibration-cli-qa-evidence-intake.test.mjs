// Public calibration only (#3012). Exercise real argument parsing and metadata loading.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

import { runCliAsSubprocess } from './helpers/cli.mjs';
import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import { createRepoWithSilentCatchChange } from './helpers/temp-repo.mjs';

test('mixed CLI contexts retain the explicit non-default selection', async (t) => {
  const { dir, cleanup } = await createRepoWithSilentCatchChange();
  t.after(cleanup);
  const resolve = async (context) => {
    const args = ['skills', 'resolve', '--path', 'src/app.js', '--output', 'json'];
    if (context) args.push('--context', context);
    const run = await runCliAsSubprocess(args, {
      cwd: dir,
      env: { RIVER_AVAILABLE_CONTEXTS: '' },
    });
    assert.equal(run.code, 0, run.stderr);
    if (context.includes('qaEvidence')) {
      assert.match(run.stderr, /--context qaEvidence is ignored/);
    }
    return JSON.parse(run.stdout).selected;
  };
  const plain = await resolve('');
  const explicit = await resolve('tests');
  assert.notDeepEqual(explicit, plain);
  assert.deepEqual(await resolve('qaEvidence,tests,qaEvidence'), explicit);
});

const qa = 'qa-evidence-consistency';
for (const ids of [
  [qa, 'test-existence'],
  ['test-existence', qa],
]) {
  for (const full of [false, true]) {
    test(`replay checks every skill in ${full ? 'artifact' : 'bare plan'}: ${ids.join(', ')}`, async (t) => {
      const cwd = createTempDir({ prefix: 'river-calibration-' });
      t.after(() => cleanupTempDirAsync(cwd));
      const path = join(cwd, 'plan.json');
      const plan = {
        selectedSkills: ids.map((id) => ({ id })),
        skippedSkills: [],
        plannerMode: 'off',
      };
      const artifact = {
        version: '1',
        timestamp: '2026-01-01T00:00:00Z',
        phase: 'downstream',
        status: 'ok',
        plan,
      };
      writeFileSync(path, JSON.stringify(full ? artifact : plan));
      const args = ['review', 'exec', '--plan', path];
      const echo = await runCliAsSubprocess([...args, '--dry-run'], { cwd });
      assert.equal(echo.code, 0, echo.stderr);
      assert.deepEqual(
        JSON.parse(echo.stdout).plan.selectedSkills.map(({ id }) => id),
        ids
      );
      const run = await runCliAsSubprocess(args, { cwd });
      assert.equal(run.code, 1, run.stderr);
      assert.match(
        run.stderr,
        /cannot run qa-evidence-consistency: it requires the qaEvidence input context/
      );
      assert.equal(run.stdout, '');
    });
  }
}

test('run retains ordinary environment contexts around the reserved value', async (t) => {
  const { dir, cleanup } = await createRepoWithSilentCatchChange();
  t.after(cleanup);
  const run = await runCliAsSubprocess(['run', '.', '--dry-run', '--output', 'json'], {
    cwd: dir,
    env: { RIVER_AVAILABLE_CONTEXTS: 'tests,qaEvidence,tests' },
  });
  assert.equal(run.code, 0, run.stderr);
  const line = run.stderr.split('\n').find((entry) => entry.startsWith('Contexts:'));
  assert.ok(line, run.stderr);
  const contexts = line.slice('Contexts:'.length).trim().split(', ');
  assert.equal(contexts.filter((value) => value === 'tests').length, 1);
  assert.ok(contexts.includes('diff'));
  assert.ok(!contexts.includes('qaEvidence'));
});
