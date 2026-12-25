import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { load } from 'js-yaml';
import { test } from 'node:test';

const cli = resolve(import.meta.dirname, '../runners/cli');

test('create skill owns --version without changing CLI version output', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'river-version-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const file of ['src', 'bin', 'package.json']) {
    cpSync(join(cli, file), join(root, 'runners/cli', file), { recursive: true });
  }
  symlinkSync(resolve(cli, '../../node_modules'), join(root, 'node_modules'), 'junction');
  symlinkSync(resolve(cli, '../core'), join(root, 'runners/core'), 'junction');
  cpSync(resolve(cli, '../../scripts/templates/skill'), join(root, 'scripts/templates/skill'), {
    recursive: true,
  });
  const run = (...args) =>
    spawnSync(process.execPath, ['runners/cli/bin/river', ...args], {
      cwd: root,
      encoding: 'utf8',
      timeout: 15000,
    });
  const { version } = JSON.parse(readFileSync(join(cli, 'package.json'), 'utf8'));
  for (const args of [['--version'], ['review', '--version'], ['create', 'skill', '-V']]) {
    const result = run(...args);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout.trim(), version);
  }
  for (const [id, expected, ...args] of [
    ['custom', '1.2.3', '--version', '1.2.3'],
    ['standard', '0.1.0'],
  ]) {
    const result = run('create', 'skill', id, ...args);
    assert.equal(result.status, 0, result.stderr);
    for (const file of ['SKILL.md', 'skill.yaml']) {
      const content = readFileSync(join(root, 'skills', id, file), 'utf8');
      const yaml = file === 'SKILL.md' ? content.split(/^---\r?$/m)[1] : content;
      assert.equal(load(yaml).version, expected, file);
    }
  }
  assert.equal(run('create', 'skill', 'invalid', '--version', 'bad').status, 1);
  assert.ok(!existsSync(join(root, 'skills', 'invalid')));
});
