import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const command = read('commands/qa.md');
const dist = 'plugin-dist/river-review';
const template = command.split('## 4.')[1].split('```bash')[1].split('```')[0];
const fixtures = 'tests/fixtures/qa-minimal-input';

// Extract the optional arguments from the actual command example. Do not run a shell.
function convert(file, values, map = 'map.json') {
  const options = [];
  for (const [, flag, key] of template.matchAll(/\[--([\w-]+)='<([\w -]+)>'\]/g)) {
    if (Object.hasOwn(values, key)) options.push('--' + flag + '=' + values[key]);
  }
  const result = spawnSync(
    process.execPath,
    [
      dist + '/bundles/qa-evidence-from-junit/index.mjs',
      '--repository=example/project',
      '--revision=' + 'a'.repeat(40),
      '--junit=' + fixtures + '/' + file,
      '--map=' + fixtures + '/' + map,
      ...options,
    ],
    { cwd: new URL('../', import.meta.url), encoding: 'utf8' }
  );
  assert.equal(result.status, 0, result.stderr);
  return { evidence: JSON.parse(result.stdout), warning: result.stderr };
}

test('QA command documents map keys and keeps name disclosure opt-in', () => {
  assert.equal(read(dist + '/commands/qa.md'), command);
  assert.match(command, /<testsuite name> > \.\.\. > <testcase name>/);
  assert.match(command, /classname` は使わない/);
  assert.doesNotMatch(template, /--show-match-examples/);
  const { warning, evidence } = convert('junit.xml', {}, 'map-classname.json');
  assert.match(warning, /No mapped entry/);
  assert.doesNotMatch(warning + JSON.stringify(evidence.gaps), /api > auth > returns 200/);
});

test('QA command writes every output under the chosen directory', () => {
  const blocks = [...command.matchAll(/```bash\n([\s\S]*?)```/g)]
    .map(([, block]) => block)
    .join('');
  assert.match(command, /argument-hint: .*\[--out-dir <dir>\]/);
  assert.match(command, /`<out-dir>\/<timestamp>`、無ければ `\.river\/qa\/<timestamp>`/);
  assert.match(command, /`mkdir -p '<output dir>'`/);
  assert.doesNotMatch(blocks, /\.river\/qa/);
  assert.deepEqual(
    [...blocks.matchAll(/(--[\w-]+)[= ]'<output dir>\/([\w-]+\.json)'/g)].map((m) => m.slice(1)),
    [
      ['--output', 'qa-evidence.json'],
      ['--qa-evidence', 'qa-evidence.json'],
      ['--qa-audit-output', 'qa-audit.json'],
      ['--qa-completion-output', 'qa-completion.json'],
    ]
  );
});

for (const values of [
  {},
  { runner: 'unittest' },
  { os: 'windows' },
  { runner: 'unittest', os: 'windows' },
]) {
  test('QA command forwards only supplied metadata ' + JSON.stringify(values), () => {
    const { evidence } = convert('junit.xml', values);
    assert.equal(evidence.execution?.runner, values.runner);
    assert.equal(evidence.environment?.os, values.os);
    assert.equal(evidence.verification[0].attempts.length, 1);
  });
}

test('QA command checks actual attempts before advising fallback', () => {
  assert.doesNotMatch(command, /`--started-at` が無ければ/);
  assert.match(command, /タイムゾーンなし/);
  const input = { command: 'npm test', integer: '0' };
  const fallback = '2026-12-17T12:00:00Z';
  const attempts = (file, extra = {}) =>
    convert(file, { ...input, ...extra }).evidence.verification[0].attempts;
  const original = attempts('junit.xml');
  assert.equal(original.length, 1);
  assert.deepEqual(attempts('junit.xml', { 'RFC 3339': fallback }), original);
  for (const file of ['junit-no-zone.xml', 'junit-missing-timestamp.xml']) {
    assert.equal(attempts(file)?.length ?? 0, 0);
    const [a] = attempts(file, { 'RFC 3339': fallback });
    assert.equal(a.startedAt, fallback);
    assert.equal(a.command, input.command);
    assert.equal(a.exitCode, 0);
  }
});
