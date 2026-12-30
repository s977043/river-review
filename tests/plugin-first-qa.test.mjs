import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  symlinkSync,
  rmSync,
  existsSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { compileSchemaFile } from './helpers/schema-validator.mjs';

const writer = fileURLToPath(new URL('../scripts/qa-plan.mjs', import.meta.url));
const entry = new URL('../skills/agent-skills/river-review/SKILL.md', import.meta.url);
const workflow = new URL(
  '../skills/agent-skills/river-review/references/QA_WORKFLOW.md',
  import.meta.url
);
const validate = compileSchemaFile('qa-plan.schema.json');
const good = { acceptanceCriteria: [{ id: 'AC-1' }, { id: 'AC-2', required: false }] };

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'rr-qa-plan-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return { dir, input: join(dir, 'input.json'), output: join(dir, 'qa-plan.json') };
}

function invoke(input, output, ...extra) {
  return spawnSync(process.execPath, [writer, '--input', input, '--output', output, ...extra], {
    encoding: 'utf8',
    timeout: 10000,
  });
}

function plan(t, payload) {
  const f = fixture(t);
  writeFileSync(f.input, JSON.stringify(payload));
  const result = invoke(f.input, f.output);
  return { ...f, result };
}

test('writer creates schema-valid basic QA even without findings', (t) => {
  const f = plan(t, good);
  assert.equal(f.result.status, 0, f.result.stderr);
  const value = JSON.parse(readFileSync(f.output, 'utf8'));
  assert.ok(validate(value), JSON.stringify(validate.errors));
  assert.deepEqual(
    value.basic.map((x) => [x.id, x.priority]),
    [
      ['ac:AC-1', 'P1'],
      ['ac:AC-2', 'P3'],
    ]
  );
  assert.deepEqual(value.additional, []);
});
test('writer retains independent findings, duplicateOf, and unknown criterion references', (t) => {
  const f = plan(t, {
    ...good,
    findings: [
      { id: 'f1', severity: 'major', criterionRefs: ['AC-2', 'AC-1'] },
      { id: 'f2', severity: 'major', criterionRefs: ['AC-2'] },
      { id: 'f3', criterionRefs: ['AC-unknown'] },
    ],
  });
  assert.equal(f.result.status, 0, f.result.stderr);
  const value = JSON.parse(readFileSync(f.output, 'utf8'));
  assert.ok(validate(value));
  assert.deepEqual(
    value.additional.map((x) => [x.id, x.duplicateOf]),
    [
      ['finding:f1', 'ac:AC-2'],
      ['finding:f2', 'ac:AC-2'],
      ['finding:f3', null],
    ]
  );
  assert.equal(value.basic.length, 2);
});
for (const [name, payload] of [
  ['missing AC', {}],
  ['empty AC', { acceptanceCriteria: [] }],
  ['duplicate normalized AC', { acceptanceCriteria: [{ id: 'AC-1' }, { id: ' AC-1 ' }] }],
  ['invalid AC ID', { acceptanceCriteria: [{ id: 'bad:id' }] }],
  [
    'AC count limit',
    { acceptanceCriteria: Array.from({ length: 201 }, (_, i) => ({ id: 'AC-' + i })) },
  ],
  ['duplicate finding', { ...good, findings: [{ id: 'f1' }, { id: 'f1' }] }],
  [
    'finding count limit',
    { ...good, findings: Array.from({ length: 501 }, (_, i) => ({ id: 'f' + i })) },
  ],
  ['bad required', { acceptanceCriteria: [{ id: 'AC-1', required: 'false' }] }],
  ['arbitrary command', { ...good, command: 'DISALLOWED_COMMAND' }],
  ['additional field', { acceptanceCriteria: [{ id: 'AC-1', text: 'DO_NOT_COPY' }] }],
  ['bad criterionRefs', { ...good, findings: [{ id: 'f1', criterionRefs: ['AC-1', {}] }] }],
]) {
  test('writer rejects ' + name + ' without a plan', (t) => {
    const f = plan(t, payload);
    assert.equal(f.result.status, 1, f.result.stderr);
    assert.match(f.result.stderr, /^qa-plan:/m);
    assert.equal(existsSync(f.output), false);
    assert.doesNotMatch(f.result.stderr, /DISALLOWED_COMMAND|DO_NOT_COPY/);
  });
}
test('writer rejects malformed and oversized input without copying data to diagnostics', (t) => {
  const f = fixture(t);
  writeFileSync(f.input, '{"PRIVATE_SENTINEL":invalid');
  let r = invoke(f.input, f.output);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^qa-plan:/m);
  assert.doesNotMatch(r.stderr, /PRIVATE_SENTINEL/);
  assert.equal(existsSync(f.output), false);
  writeFileSync(f.input, ' '.repeat(1024 * 1024 + 1));
  r = invoke(f.input, f.output);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^qa-plan:/m);
  assert.equal(existsSync(f.output), false);
});
test('writer refuses symlink input and existing output (including symlink)', (t) => {
  const f = fixture(t);
  const target = join(f.dir, 'target.json');
  writeFileSync(target, JSON.stringify(good));
  symlinkSync(target, f.input);
  let r = invoke(f.input, f.output);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^qa-plan:/m);
  assert.equal(existsSync(f.output), false);
  symlinkSync(target, f.output);
  r = invoke(target, f.output);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^qa-plan:/m);
  assert.equal(readFileSync(target, 'utf8'), JSON.stringify(good));
});
test('writer refuses duplicate options and retains existing output bytes', (t) => {
  const f = fixture(t);
  writeFileSync(f.input, JSON.stringify(good));
  writeFileSync(f.output, 'sentinel');
  assert.equal(invoke(f.input, f.output, '--output', join(f.dir, 'other.json')).status, 2);
  let r = invoke(f.input, f.output);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /^qa-plan:/m);
  assert.equal(readFileSync(f.output, 'utf8'), 'sentinel');
  assert.deepEqual(readdirSync(f.dir).sort(), ['input.json', 'qa-plan.json']);
});
test('concurrent publishers create exactly one complete plan, leave no temporary files', async (t) => {
  const f = fixture(t);
  writeFileSync(f.input, JSON.stringify(good));
  const run = () =>
    new Promise((resolve, reject) => {
      const proc = spawn(process.execPath, [writer, '--input', f.input, '--output', f.output], {
        stdio: 'ignore',
      });
      proc.on('error', reject);
      proc.on('close', resolve);
    });
  assert.deepEqual((await Promise.all([run(), run()])).sort(), [0, 1]);
  assert.ok(validate(JSON.parse(readFileSync(f.output, 'utf8'))));
  assert.deepEqual(readdirSync(f.dir).sort(), ['input.json', 'qa-plan.json']);
});

test('shared entry explicitly opts in to QA and delegates to the existing Flow and Host contract', () => {
  const text = readFileSync(entry, 'utf8');
  assert.match(text, /QA_WORKFLOW\.md/);
  assert.match(text, /QA Only|QA のみ/);
  assert.match(text, /Review Only/);
  const reference = readFileSync(workflow, 'utf8');
  for (const marker of [
    'review-qa-only',
    'review-qa',
    'Host',
    'NOT_RUN',
    'UNVERIFIED',
    '--offline',
    'INVOCATION.md',
    'FLOW_ENTRY.md',
    'qa-plan.json',
    'qa-evidence-from-junit',
    'plugin-river.mjs',
  ]) {
    assert.ok(reference.includes(marker), marker);
  }
});

test('ambiguous duplicate JSON properties are refused before the builder can lose ACs', (t) => {
  const f = fixture(t);
  for (const raw of [
    '{"acceptanceCriteria":[{"id":"AC-1"},{"id":"AC-2"}],"acceptanceCriteria":[{"id":"AC-1"}]}',
    '{"acceptanceCriteria":[{"id":"AC-1","required":true,"requ\\u0069red":false}]}',
  ]) {
    writeFileSync(f.input, raw);
    const r = invoke(f.input, f.output);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /^qa-plan:/m);
    assert.equal(existsSync(f.output), false);
  }
});
