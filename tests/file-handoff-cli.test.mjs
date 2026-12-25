import { mkdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import { spawnSyncGuarded } from './helpers/spawn-guard.mjs';
import { createTempGitRepo, runGit, writeFileRelative } from './helpers/temp-repo.mjs';

const script = fileURLToPath(new URL('../scripts/file-handoff.mjs', import.meta.url));

async function fixture(t) {
  const { dir, cleanup } = await createTempGitRepo({
    initialFiles: { 'old.js': 'export default 1;', 'removed.js': 'export default 2;' },
  });
  t.after(cleanup);
  const revision = async () => (await runGit(['rev-parse', 'HEAD'], dir)).stdout.trim();
  const base = await revision();
  await runGit(['mv', 'old.js', 'new name.js'], dir);
  await runGit(['rm', 'removed.js'], dir);
  writeFileRelative(dir, 'binary.dat', Buffer.from([0, 255, 0]));
  const unusual = '日本語|x\n## <img onerror=alert(1)>.md';
  writeFileRelative(dir, unusual, 'unique text');
  await runGit(['add', '.'], dir);
  await runGit(['commit', '-m', 'mixed changes'], dir);
  const head = await revision();

  await runGit(['config', 'diff.relative', 'true'], dir);
  mkdirSync(dir + '/nested');
  function run(from, to, options = [], overrides = {}) {
    const input = {
      runId: 'synthetic',
      base: from,
      head: to,
      reviewCoverage: { fileScope: { selected: ['new name.js'], excluded: [] }, units: [] },
      findings: [],
      bindings: [],
      evidence: [],
      questions: [],
      ...overrides,
    };
    writeFileRelative(dir, 'input.json', JSON.stringify(input));
    const result = spawnSyncGuarded(
      process.execPath,
      [script, from, to, '../input.json', ...options],
      {
        cwd: dir + '/nested',
        encoding: 'utf8',
        timeout: 15000,
      }
    );
    assert.ifError(result.error);
    return result;
  }

  return { base, head, run, unusual };
}

test('file handoff preserves exact Git paths and accounts for changes outside selected scope', async (t) => {
  const { base, head, run, unusual } = await fixture(t);
  const result = run(base, head);
  assert.equal(result.status, 0, result.stderr);
  const { rows } = JSON.parse(result.stdout);
  assert.deepEqual(
    rows.map((row) => row.path).sort(),
    ['binary.dat', 'new name.js', 'removed.js', unusual].sort()
  );
  assert.equal(rows.find((row) => row.path === 'new name.js').previousPath, 'old.js');
  const markdown = run(base, head, ['--markdown']);
  assert.equal(markdown.status, 0, markdown.stderr);
  assert.match(markdown.stdout, /日本語/);
  assert.doesNotMatch(markdown.stdout, /<img|^## <|日本語\|x/m);
});

test('file handoff distinguishes empty diffs from unresolved revisions', async (t) => {
  const { head, run } = await fixture(t);
  const empty = run(head, head, [], { reviewCoverage: null });
  assert.equal(empty.status, 0, empty.stderr);
  assert.deepEqual(JSON.parse(empty.stdout).rows, []);
  for (const ref of ['0'.repeat(head.length), '--help']) {
    const invalid = run(ref, head);
    assert.equal(invalid.status, 1, invalid.stderr);
    assert.equal(invalid.stdout, '');
  }
});

test('file handoff matches evidence to the requested Git range and the new side of renames', async (t) => {
  const { base, head, run } = await fixture(t);
  const binding = { path: 'new name.js', ref: 'qa-rename' };
  const record = {
    ...binding,
    runId: 'synthetic',
    base,
    head,
    method: 'integration',
    execution: 'observed',
  };
  for (const [evidence, expected] of [
    [record, 'observed'],
    [{ ...record, head: base }, 'unknown'],
    [{ ...record, path: 'old.js' }, 'unknown'],
  ]) {
    const result = run(base, head, [], { bindings: [binding], evidence: [evidence] });
    assert.equal(result.status, 0, result.stderr);
    const { rows } = JSON.parse(result.stdout);
    assert.equal(rows.find((row) => row.path === binding.path).execution, expected);
    assert.ok(
      rows.filter((row) => row.path !== binding.path).every((row) => row.execution === 'unknown')
    );
  }
});
test('handoff separates questions from existing escalation and preserves critical issues', async (t) => {
  const { base, head, run } = await fixture(t);
  const overrides = {
    questions: [{ path: 'new name.js', owner: 'DB team' }],
    issues: [{ file: 'new name.js', severity: 'critical', id: 'alert' }],
  };
  const plain = run(base, head, ['--markdown'], overrides);
  assert.match(plain.stdout, /critical/);
  assert.match(plain.stdout, /DB team/);
  assert.match(plain.stdout, /不完全/);
  assert.doesNotMatch(plain.stdout, /人間レビュー/);
  const escalated = run(base, head, ['--markdown'], {
    ...overrides,
    gate: { decision: 'ESCALATE' },
    llmNotExecuted: true,
  });
  assert.match(escalated.stdout, /人間レビュー/);
  assert.match(escalated.stdout, /未実行/);
});
