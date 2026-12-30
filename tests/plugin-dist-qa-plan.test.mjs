// Copy the published distribution out of the checkout, as a host plugin installation does.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../plugin-dist/river-review/', import.meta.url));
const SOURCE = fileURLToPath(new URL('../scripts/qa-plan.mjs', import.meta.url));

function fixture(t) {
  const work = mkdtempSync(join(tmpdir(), 'rr-cold-qa-'));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  const root = join(work, 'installed plugin');
  cpSync(DIST, root, { recursive: true, dereference: true });
  assert.equal(existsSync(join(root, 'package.json')), false);
  assert.equal(existsSync(join(root, 'node_modules')), false);
  assert.equal(existsSync(join(root, 'scripts', 'qa-plan.mjs')), false);
  const bundle = join(root, 'bundles', 'qa-plan', 'index.mjs');
  assert.ok(existsSync(bundle), 'QA plan writer must ship in the installed plugin');
  const target = join(work, 'target repository');
  mkdirSync(target);
  const run = join(work, 'run');
  mkdirSync(run);
  return { root, bundle, target, run };
}

function runNode(script, args, cwd) {
  // Avoid inherited Node resolution hooks and River source-checkout override.
  const env = { ...process.env };
  for (const key of ['NODE_PATH', 'NODE_OPTIONS', 'NODE_TEST_CONTEXT', 'RIVER_REPO_ROOT'])
    delete env[key];
  return spawnSync(process.execPath, [script, ...args], {
    cwd,
    env,
    encoding: 'utf8',
    timeout: 60000,
  });
}

function writeJson(file, value) {
  writeFileSync(file, JSON.stringify(value));
}

function invoke(f, input, output, entry = f.bundle) {
  return runNode(entry, ['--input', input, '--output', output], f.target);
}

test('cold installed QA writer and Skill agree, and writer output equals the source writer', (t) => {
  const f = fixture(t);
  const skill = readFileSync(
    join(f.root, 'skills/agent-skills/river-review/references/QA_WORKFLOW.md'),
    'utf8'
  );
  assert.match(skill, /bundles\/qa-plan\/index\.mjs/);
  const input = join(f.run, 'input.json');
  writeJson(input, {
    acceptanceCriteria: [{ id: 'AC-1' }, { id: 'AC-2', required: false }],
    findings: [{ id: 'F-1', severity: 'major', criterionRefs: ['AC-1'] }],
  });
  const output = join(f.run, 'plan.json');
  const reference = join(f.run, 'source.json');
  const bundled = invoke(f, input, output);
  assert.equal(bundled.status, 0, bundled.stderr);
  const source = invoke(f, input, reference, SOURCE);
  assert.equal(source.status, 0, source.stderr);
  assert.equal(readFileSync(output, 'utf8'), readFileSync(reference, 'utf8'));
  const plan = JSON.parse(readFileSync(output, 'utf8'));
  assert.equal(plan.basic.length, 2);
  assert.equal(plan.additional.length, 1);
});

test('cold installed writer refuses ambiguous or injected input, and never replaces output', (t) => {
  const f = fixture(t);
  const input = join(f.run, 'input.json');
  const output = join(f.run, 'plan.json');
  for (const raw of [
    '{"acceptanceCriteria":[{"id":"AC-1","required":true,"requ\\u0069red":false}]}',
    '{"acceptanceCriteria":[{"id":"AC-1"}],"command":"UNTRUSTED"}',
  ]) {
    writeFileSync(input, raw);
    const rejected = invoke(f, input, output);
    assert.equal(rejected.status, 1, rejected.stderr);
    assert.equal(existsSync(output), false);
    assert.doesNotMatch(rejected.stderr, /UNTRUSTED/);
  }
  writeJson(input, { acceptanceCriteria: [{ id: 'AC-1' }] });
  writeFileSync(output, 'existing');
  const rejected = invoke(f, input, output);
  assert.equal(rejected.status, 1, rejected.stderr);
  assert.equal(readFileSync(output, 'utf8'), 'existing');
});

test('cold installed writer feeds the existing Host JUnit and offline QA audit without approval', (t) => {
  const f = fixture(t);
  const git = (...args) => {
    const r = spawnSync('git', args, { cwd: f.target, encoding: 'utf8', timeout: 10000 });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  git('init');
  git('config', 'user.name', 'QA fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  writeFileSync(
    join(f.target, 'fixture.test.mjs'),
    [
      "import test from 'node:test';",
      "import assert from 'node:assert/strict';",
      "test('pass-fixture', () => assert.equal(1, 1));",
      "test('fail-fixture', () => assert.equal(1, 2));",
      "test('skip-fixture', { skip: true }, () => {});",
      '',
    ].join('\n')
  );
  git('add', 'fixture.test.mjs');
  git('commit', '-m', 'synthetic fixture');
  const revision = git('rev-parse', 'HEAD');
  const ids = ['AC-1', 'AC-2', 'AC-3', 'AC-4'];
  const input = join(f.run, 'input.json');
  writeJson(input, { acceptanceCriteria: ids.map((id) => ({ id })) });
  const planPath = join(f.run, 'qa-plan.json');
  const planned = invoke(f, input, planPath);
  assert.equal(planned.status, 0, planned.stderr);
  const plan = JSON.parse(readFileSync(planPath, 'utf8'));
  assert.deepEqual(
    plan.basic.map((item) => item.id),
    ids.map((id) => 'ac:' + id)
  );
  // Only the Host selects test commands. The plan cannot execute anything.
  const command = ['--test', '--test-reporter=junit', 'fixture.test.mjs'];
  const started = new Date().toISOString();
  const result = runNode(command[0], command.slice(1), f.target);
  assert.equal(result.status, 1, result.stderr);
  assert.equal(git('rev-parse', 'HEAD'), revision);
  assert.equal(git('status', '--porcelain'), '');
  const artifacts = join(f.run, 'artifacts');
  mkdirSync(artifacts);
  const junit = join(artifacts, 'junit.xml');
  writeFileSync(junit, result.stdout);
  const map = join(f.run, 'map.json');
  writeJson(
    map,
    Object.fromEntries(
      ids.map((id, i) => [
        id,
        [['pass-fixture', 'fail-fixture', 'skip-fixture', 'missing-fixture'][i]],
      ])
    )
  );
  const evidence = join(f.run, 'evidence.json');
  const converted = runNode(
    join(f.root, 'bundles/qa-evidence-from-junit/index.mjs'),
    [
      '--map',
      map,
      '--junit',
      junit,
      '--artifact-root',
      'artifacts',
      '--artifact-path',
      'junit.xml',
      '--repository',
      'example/synthetic',
      '--revision',
      revision,
      '--started-at',
      started,
      '--command',
      'node ' + command.join(' '),
      '--exit-code',
      String(result.status),
      '--output',
      evidence,
    ],
    f.target
  );
  assert.equal(converted.status, 0, converted.stderr);
  const tasks = join(f.run, 'tasks.md');
  writeFileSync(tasks, ids.map((id) => '- [ ] ' + id + ' synthetic criterion').join('\n') + '\n');
  const audit = join(f.run, 'audit.json');
  const completion = join(f.run, 'completion.json');
  const reviewed = runNode(
    join(f.root, 'scripts/plugin-river.mjs'),
    [
      'run',
      '.',
      '--offline',
      '--entry',
      'review-qa-only',
      '--qa-evidence',
      evidence,
      '--qa-artifacts',
      artifacts,
      '--qa-audit-output',
      audit,
      '--artifact',
      'tasks=' + tasks,
      '--qa-completion-output',
      completion,
    ],
    f.target
  );
  assert.equal(reviewed.status, 0, reviewed.stderr);
  const observed = JSON.parse(readFileSync(audit, 'utf8'));
  assert.equal(observed.accepted, true);
  assert.equal(observed.populationDetermined, false);
  assert.deepEqual(
    observed.criteria.map((item) => [item.acId, item.status, item.verified]),
    [
      ['AC-1', 'PASS', false],
      ['AC-2', 'FAIL', false],
      ['AC-3', 'SKIP', false],
      ['AC-4', 'NOT_RUN', false],
    ]
  );
  assert.equal(JSON.parse(readFileSync(completion, 'utf8')).state, 'UNVERIFIED');
});
