// scripts/experiments/qa-audit-mutation-eval.mjs (#2987): a mutation that does not apply exactly
// once is INVALID, a failing baseline makes the run INCONCLUSIVE, and the evaluated repository is
// never written. The real mutation table is not run here; each case uses a throwaway repository.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { applyMutation } from '../scripts/experiments/qa-audit-mutation-eval.mjs';

const SCRIPT = fileURLToPath(
  new URL('../scripts/experiments/qa-audit-mutation-eval.mjs', import.meta.url)
);
let scratch;

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

// A repository whose one test passes on `value() === expected`, and a table mutating `value`.
function fixtureRepo(name, expected) {
  const repo = join(scratch, name);
  mkdirSync(join(repo, 'src'), { recursive: true });
  mkdirSync(join(repo, 'tests'));
  writeFileSync(join(repo, 'src', 'value.mjs'), 'export const value = () => 1;\n');
  writeFileSync(
    join(repo, 'tests', 'value.test.mjs'),
    [
      "import assert from 'node:assert/strict';",
      "import { test } from 'node:test';",
      "import { value } from '../src/value.mjs';",
      `test('value is ${expected}', () => assert.equal(value(), ${expected}));`,
      '',
    ].join('\n')
  );
  git(repo, 'init', '-q');
  git(repo, 'add', '.');
  git(repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', 'fixture');
  const table = join(scratch, `${name}-mutations.json`);
  writeFileSync(
    table,
    JSON.stringify({
      schemaVersion: 1,
      testSelection: { dir: 'tests', suffix: '.test.mjs', patterns: ['value'] },
      mutations: [
        {
          id: 'V1',
          file: 'src/value.mjs',
          before: '() => 1',
          after: '() => 2',
          threat: 'value changes',
        },
      ],
    })
  );
  return { repo, table };
}

function evaluate({ repo, table }, out) {
  const run = spawnSync(
    process.execPath,
    [SCRIPT, '--repo', repo, '--rev', 'HEAD', '--mutations', table, '--out', out],
    { encoding: 'utf8' }
  );
  return { code: run.status, result: JSON.parse(readFileSync(out, 'utf8')), stderr: run.stderr };
}

describe('qa-audit-mutation-eval', () => {
  before(() => {
    scratch = mkdtempSync(join(tmpdir(), 'qa-audit-mutation-eval-test-'));
  });
  after(() => rmSync(scratch, { recursive: true, force: true }));
  test('a mutation whose before text is absent or repeated is INVALID', () => {
    assert.deepEqual(applyMutation('a b', { before: 'c', after: 'd' }), {
      status: 'INVALID',
      occurrences: 0,
    });
    assert.deepEqual(applyMutation('a a', { before: 'a', after: 'b' }), {
      status: 'INVALID',
      occurrences: 2,
    });
    assert.deepEqual(applyMutation('a b', { before: 'a', after: 'c' }), {
      status: 'APPLIED',
      occurrences: 1,
      text: 'c b',
    });
  });

  test('a baseline that fails makes the evaluation INCONCLUSIVE before any mutation', () => {
    const fixture = fixtureRepo('failing-baseline', 2);
    const { code, result } = evaluate(fixture, join(scratch, 'failing-baseline.json'));
    assert.equal(code, 3);
    assert.equal(result.verdict, 'INCONCLUSIVE');
    assert.ok(result.inconclusiveReasons.some((reason) => reason.startsWith('baseline:')));
    assert.deepEqual(result.mutations, []);
  });

  test('the evaluated repository is not written and the temporary root is removed', () => {
    const fixture = fixtureRepo('clean-tree', 1);
    const head = git(fixture.repo, 'rev-parse', 'HEAD');
    const { result, stderr } = evaluate(fixture, join(scratch, 'clean-tree.json'));
    assert.equal(
      result.mutations[0]?.result,
      'killed',
      `${stderr}\ninconclusive: ${JSON.stringify(result.inconclusiveReasons)}`
    );
    assert.equal(git(fixture.repo, 'status', '--porcelain', '--ignored'), '');
    assert.equal(git(fixture.repo, 'rev-parse', 'HEAD'), head);
    assert.equal(
      readFileSync(join(fixture.repo, 'src', 'value.mjs'), 'utf8'),
      'export const value = () => 1;\n'
    );
    assert.equal(result.checks.rootRemoved, true);
    const inside = spawnSync(
      process.execPath,
      [SCRIPT, '--repo', fixture.repo, '--out', join(fixture.repo, 'out.json')],
      { encoding: 'utf8' }
    );
    assert.equal(inside.status, 2);
    assert.match(inside.stderr, /--out must be outside the repository/);
  });
});
