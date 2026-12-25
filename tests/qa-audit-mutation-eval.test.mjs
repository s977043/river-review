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

import { applyMutation, classifyEffect } from '../scripts/experiments/qa-audit-mutation-eval.mjs';

const SCRIPT = fileURLToPath(
  new URL('../scripts/experiments/qa-audit-mutation-eval.mjs', import.meta.url)
);
let scratch;

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

const V1 = {
  id: 'V1',
  file: 'src/value.mjs',
  before: '() => 1',
  after: '() => 2',
  threat: 'value changes',
};

// A repository whose one test passes on `value() === expected`, and a table mutating `value`.
function fixtureRepo(name, expected, mutations = [V1]) {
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
      mutations,
    })
  );
  return { repo, table };
}

function evaluate({ repo, table }, out, extra = []) {
  const run = spawnSync(
    process.execPath,
    [SCRIPT, '--repo', repo, '--rev', 'HEAD', '--mutations', table, '--out', out, ...extra],
    { encoding: 'utf8' }
  );
  return { code: run.status, result: JSON.parse(readFileSync(out, 'utf8')), stderr: run.stderr };
}

// The witness summary shape classifyEffect compares; `patch` overrides one field.
const summary = (patch = {}) => ({
  accepted: true,
  rejectReasons: [],
  globalReasonCodes: ['QA_AC_POPULATION_UNKNOWN'],
  criteria: [{ acId: 'AC-1', verified: false, reasonCodes: ['QA_EXECUTION_RUNNER_MISSING'] }],
  completion: { state: 'UNVERIFIED', outcome: null },
  projection: null,
  ...patch,
});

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

  test('--only with an id the table does not have is a usage error, not EVALUATED', () => {
    const fixture = fixtureRepo('only-unknown', 1);
    const out = join(scratch, 'only-unknown.json');
    for (const only of ['NOPE', 'V1,NOPE']) {
      const r = spawnSync(
        process.execPath,
        [
          SCRIPT,
          '--repo',
          fixture.repo,
          '--mutations',
          fixture.table,
          '--only',
          only,
          '--out',
          out,
        ],
        { encoding: 'utf8' }
      );
      assert.equal(r.status, 2, r.stderr);
      assert.match(r.stderr, /--only names unknown mutation ids: NOPE/);
    }
    const empty = spawnSync(
      process.execPath,
      [SCRIPT, '--repo', fixture.repo, '--only', ',', '--out', out],
      { encoding: 'utf8' }
    );
    assert.equal(empty.status, 2);
    assert.match(empty.stderr, /--only needs at least one mutation id/);
  });

  test('classifyEffect names what a mutation changed, first match wins', () => {
    const cases = [
      [null, summary(), 'unmeasured'],
      [summary(), summary(), 'none'],
      [
        summary(),
        summary({ criteria: [{ acId: 'AC-1', verified: true, reasonCodes: [] }] }),
        'verdict-flip',
      ],
      [summary(), summary({ completion: { state: 'COMPLETE', outcome: null } }), 'verdict-flip'],
      [summary(), summary({ accepted: false }), 'acceptance-change'],
      [
        summary(),
        summary({ completion: { state: 'UNVERIFIED', outcome: 'x' } }),
        'outcome-changed',
      ],
      [summary(), summary({ globalReasonCodes: [] }), 'reason-code-only'],
      [
        summary(),
        summary({ criteria: [{ acId: 'AC-1', verified: false, reasonCodes: [] }] }),
        'reason-code-only',
      ],
      [summary(), summary({ extra: 1 }), 'other-detail'],
    ];
    for (const [before, after, expected] of cases) {
      assert.equal(classifyEffect(before, after), expected, JSON.stringify(after));
    }
  });

  test('a surviving mutation is split by its declared equivalence', () => {
    const fixture = fixtureRepo('survived', 1, [
      { id: 'S1', file: 'src/value.mjs', before: 'value = ', after: 'value =  ', threat: 'none' },
      {
        id: 'S2',
        file: 'src/value.mjs',
        before: '=> 1',
        after: '=> (1)',
        threat: 'none',
        equivalence: 'parentheses do not change the value',
      },
    ]);
    const { code, result, stderr } = evaluate(fixture, join(scratch, 'survived.json'), [
      '--no-full-recheck',
    ]);
    assert.equal(code, 0, stderr);
    assert.equal(result.verdict, 'EVALUATED');
    assert.deepEqual(
      result.mutations.map((m) => [m.id, m.result]),
      [
        ['S1', 'survived-unclassified'],
        ['S2', 'survived-equivalent-on-witness'],
      ]
    );
  });

  test('bundle paths stay local to each archive and cannot dirty the next run', () => {
    const fixture = fixtureRepo('bundle-paths', 1);
    for (const name of ['@vercel/ncc', 'ajv']) {
      const dir = join(fixture.repo, 'node_modules', name);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'marker'), 'original');
    }
    const checks = [
      "import { readFileSync, realpathSync, writeFileSync } from 'node:fs';",
      "import { resolve } from 'node:path';",
      "test('bundle value paths', () => {",
      "  for (const name of ['@vercel/ncc', 'ajv']) {",
      "    const marker = resolve('node_modules', name, 'marker');",
      '    assert.equal(realpathSync(marker), marker);',
      "    assert.equal(readFileSync(marker, 'utf8'), 'original');",
      "    writeFileSync(marker, 'local');",
      '  }',
      '});',
    ];
    const path = join(fixture.repo, 'tests', 'value.test.mjs');
    writeFileSync(path, readFileSync(path, 'utf8') + checks.join('\n'));
    git(fixture.repo, 'add', 'tests');
    git(
      fixture.repo,
      '-c',
      'user.name=t',
      '-c',
      'user.email=t@example.com',
      'commit',
      '-qm',
      'paths'
    );
    const { code, result } = evaluate(fixture, join(scratch, 'paths.json'));
    assert.equal(code, 0);
    assert.deepEqual(result.mutations[0].failedTests, ['value is 1']);
    for (const name of ['@vercel/ncc', 'ajv']) {
      assert.equal(
        readFileSync(join(fixture.repo, 'node_modules', name, 'marker'), 'utf8'),
        'original'
      );
    }
  });

  test('one INVALID mutation makes the whole evaluation INCONCLUSIVE', () => {
    const fixture = fixtureRepo('invalid', 1, [
      V1,
      { id: 'X1', file: 'src/value.mjs', before: 'absent', after: 'x', threat: 'none' },
    ]);
    const { code, result } = evaluate(fixture, join(scratch, 'invalid.json'));
    assert.equal(code, 3);
    assert.equal(result.verdict, 'INCONCLUSIVE');
    assert.deepEqual(result.inconclusiveReasons, ['at least one mutation is INVALID']);
    assert.deepEqual(
      result.mutations.map((m) => [m.id, m.result]),
      [
        ['V1', 'killed'],
        ['X1', 'INVALID'],
      ]
    );
  });
});
