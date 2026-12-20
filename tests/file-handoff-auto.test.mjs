import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { spawnSyncGuarded } from './helpers/spawn-guard.mjs';
import { createTempGitRepo, runGit, writeFileRelative } from './helpers/temp-repo.mjs';
const cli = fileURLToPath(new URL('../src/cli.mjs', import.meta.url));

for (const scenario of ['normal', 'optimized', 'excluded', 'empty', 'dirty']) {
  test('run offline file handoff: ' + scenario, async (t) => {
    const { dir, cleanup } = await createTempGitRepo({
      initialFiles: {
        '.gitignore': '.river/runs/\n',
        '.river-review.json': JSON.stringify({ exclude: { files: ['ignored.js'] } }),
        'start.js': '// start',
      },
    });
    t.after(cleanup);
    const base = (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
    const path =
      scenario === 'optimized'
        ? 'docs/notes.md'
        : scenario === 'excluded'
          ? 'ignored.js'
          : 'change.js';
    if (scenario !== 'empty') {
      writeFileRelative(dir, path, 'export const value = 1;');
      await runGit(['add', path], dir);
      await runGit(['commit', '-m', 'add change'], dir);
    }
    if (scenario === 'dirty') writeFileRelative(dir, path, '// dirty');
    const target = join(dir, '.git', 'handoff.json');
    function run(enabled, output = target) {
      const env = { ...process.env };
      delete env.RIVER_FILE_HANDOFF;
      delete env.GITHUB_STEP_SUMMARY;
      if (enabled) env.RIVER_FILE_HANDOFF = output;
      const result = spawnSyncGuarded(
        process.execPath,
        [cli, 'run', '--offline', '--base', base, '--output', 'json'],
        { cwd: dir, encoding: 'utf8', env, timeout: 30000 }
      );
      assert.ifError(result.error);
      return result;
    }
    const off = run(false);
    assert.equal(off.status, 0, off.stderr);
    assert(!existsSync(target));
    const on = run(true);
    assert.equal(on.status, off.status);
    assert.equal(on.stdout, off.stdout);
    if (scenario === 'dirty') {
      assert(!existsSync(target));
      assert.match(on.stderr, /handoff/i);
      return;
    }
    const raw = readFileSync(target, 'utf8');
    const report = JSON.parse(raw);
    assert.equal(report.base, base);
    assert.equal(report.head, (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim());
    assert.equal(report.rows.length, scenario === 'empty' ? 0 : 1);
    if (process.platform !== 'win32') assert.equal(statSync(target).mode & 0o077, 0);
    if (scenario !== 'empty') {
      assert.equal(report.rows[0].path, path);
      assert.equal(report.rows[0].execution, 'unknown');
      assert.equal(
        report.rows[0].selection,
        scenario === 'optimized'
          ? 'diff_optimization'
          : scenario === 'excluded'
            ? 'configured_exclusion'
            : 'selected'
      );
    }
    assert.equal(
      report.reviewState,
      scenario === 'normal' ? 'result_available' : scenario === 'optimized' ? 'excluded' : scenario
    );
    assert.equal(report.scopeComplete, true);
    assert.equal(report.llmNotExecuted, true);
    if (scenario === 'optimized' || scenario === 'normal') {
      const markdown = join(dir, '.git', 'report.md');
      const md = run(true, markdown);
      assert.equal(md.status, off.status);
      assert.equal(md.stdout, off.stdout);
      assert.ok(readFileSync(markdown, 'utf8').includes(path));
    }
    if (scenario === 'excluded') {
      assert.equal(on.stdout, '');
      const again = run(true);
      assert.equal(again.status, off.status);
      assert.match(again.stderr, /handoff/i);
      assert.equal(readFileSync(target, 'utf8'), raw);
    }
  });
}

test('GitHub Actions auto-save does not invalidate the just-reviewed clean revision', async (t) => {
  const { dir, cleanup } = await createTempGitRepo({ initialFiles: { 'start.js': '// start' } });
  t.after(cleanup);
  const base = (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
  writeFileRelative(dir, 'change.js', 'export const value = 1;');
  await runGit(['add', 'change.js'], dir);
  await runGit(['commit', '-m', 'add change'], dir);
  const target = join(dir, '.git', 'handoff.json');
  const env = {
    ...process.env,
    GITHUB_ACTIONS: 'true',
    RIVER_AUTO_SAVE: 'true',
    RIVER_FILE_HANDOFF: target,
  };
  delete env.GITHUB_STEP_SUMMARY;
  const result = spawnSyncGuarded(
    process.execPath,
    [cli, 'run', '--offline', '--base', base, '--output', 'json'],
    { cwd: dir, encoding: 'utf8', env, timeout: 30000 }
  );
  assert.ifError(result.error);
  assert.equal(result.status, 0, result.stderr);
  assert.ok(existsSync(join(dir, '.river', 'runs')));
  assert.ok(existsSync(target), result.stderr);
  assert.equal(JSON.parse(readFileSync(target, 'utf8')).rows[0].path, 'change.js');
});
