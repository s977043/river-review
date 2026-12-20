import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { prepareVerify, buildAuditInputs } from '../src/lib/review-verify.mjs';

const audit = {
  id: 'plangate-verification-audit',
  name: 'Audit',
  phase: 'upstream',
  applyTo: ['**/review-self.md', '**/review-external.md'],
};
const other = { id: 'ordinary', name: 'Other', phase: 'upstream' };
async function fixture(t) {
  const target = await mkdtemp(join(tmpdir(), 'rr-verify-'));
  t.after(() => rm(target, { recursive: true, force: true }));
  const put = (file, data) => writeFile(join(target, file), data);
  await put('notes.md', 'review marker');
  await put('diff.patch', '');
  return {
    put,
    opts: { target, skills: [audit, other], cliArtifacts: { 'review-self': 'notes.md' } },
  };
}

for (const id of ['review-self', 'review-external']) {
  test('verify delivers arbitrary filenames by ID with an empty diff: ' + id, async (t) => {
    const { put, opts } = await fixture(t);
    await put(id + '.md', 'default');
    await put('other.md', 'configured');
    const input = {
      ...opts,
      cliArtifacts: { [id]: 'notes.md' },
      configArtifacts: { [id]: 'other.md' },
    };
    const prepared = await prepareVerify(input);
    assert.deepEqual(prepared.plan.skippedSkills, [
      { id: 'ordinary', reasons: ['not-verify-skill'] },
    ]);
    assert.deepEqual(
      buildAuditInputs(prepared, opts.skills).map((x) => x.artifacts[id]),
      ['review marker']
    );
    assert.equal(prepared.artifacts.diff, '');
    assert.equal((await prepareVerify({ ...input, cliArtifacts: {} })).artifacts[id], 'configured');
  });
}

test('verify distinguishes unreadable, absent, blank and oversized inputs', async (t) => {
  const { opts, put } = await fixture(t);
  await assert.rejects(prepareVerify({ ...opts, cliArtifacts: {} }), { code: 'no-review-input' });
  for (const value of ['', '  ', 'x'.repeat(1025)]) {
    await put('bad.md', value);
    await assert.rejects(
      prepareVerify({
        ...opts,
        maxBytes: 1024,
        cliArtifacts: { ...opts.cliArtifacts, 'review-external': 'bad.md' },
      }),
      /review-external/
    );
  }
  for (const file of ['missing.md', '.', '.env', '']) {
    await assert.rejects(
      prepareVerify({ ...opts, cliArtifacts: { ...opts.cliArtifacts, plan: file } }),
      /plan/
    );
  }
});

test('verify uses committed git diff only and rejects missing base', async (t) => {
  const { opts, put } = await fixture(t);
  await rm(join(opts.target, 'diff.patch'));
  const git = (...args) => execFileSync('git', args, { cwd: opts.target });
  await assert.rejects(prepareVerify(opts), /diff/);
  git('init', '-q', '-b', 'topic');
  const commit = () =>
    git(
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=fixture@example.org',
      'commit',
      '-qm',
      'fixture',
      '--allow-empty'
    );
  commit();
  await assert.rejects(prepareVerify(opts), /diff/);
  git('branch', 'main');
  assert.equal((await prepareVerify(opts)).artifacts.diff, '');
  await put('sample.txt', 'committed marker');
  git('add', 'sample.txt');
  commit();
  git('update-ref', 'refs/remotes/origin/release/main', 'main');
  git('symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/release/main');
  git('branch', '-f', 'main', 'HEAD');
  await put('sample.txt', 'uncommitted marker');
  const { artifacts } = await prepareVerify(opts);
  assert.match(artifacts.diff, /committed marker/);
  assert.doesNotMatch(artifacts.diff, /uncommitted/);
});

test('verify replay rechecks live definitions, separates plan material and ignores injected order', async (t) => {
  const { opts, put } = await fixture(t);
  await put('plan.md', 'plan input');
  await put('review-external.md', 'second');
  const plan = {
    selectedSkills: [other, audit].map(({ id, name }) => ({ id, name })),
    plannerMode: 'order',
  };
  await put(
    'saved.json',
    JSON.stringify({
      version: '1',
      timestamp: '2026-01-01T00:00:00Z',
      status: 'ok',
      phase: 'upstream',
      plan,
    })
  );
  const prepared = await prepareVerify({ ...opts, planFile: 'saved.json' });
  assert.deepEqual(
    prepared.plan.selectedSkills.map((s) => s.id),
    [audit.id]
  );
  assert.equal(prepared.artifacts.plan, 'plan input');
  assert.equal(prepared.artifacts['review-external'], 'second');
  assert.throws(() => buildAuditInputs(prepared, [other]), /unknown/);
  assert.throws(() => buildAuditInputs({ ...prepared, plan }, opts.skills), /eligible/);
});

test('verify rejects invalid, forged, unknown, duplicate or non-audit replay', async (t) => {
  const { opts, put } = await fixture(t);
  for (const selectedSkills of [
    [],
    [other],
    [{ id: 'unknown', name: 'x' }],
    [{ ...other, outputKind: ['review-audit'] }],
    [audit, audit].map(({ id, name }) => ({ id, name })),
  ]) {
    await put('saved.json', JSON.stringify({ selectedSkills }));
    await assert.rejects(
      prepareVerify({ ...opts, planFile: 'saved.json' }),
      /plan|eligible|unknown|duplicate/
    );
  }
});

test('verify filters by phase, dependencies and logical input paths', async (t) => {
  const { opts } = await fixture(t);
  const skill = { ...other, outputKind: ['review-audit'], dependencies: ['test_runner'] };
  const skills = [
    skill,
    { ...audit, phase: 'downstream' },
    { ...skill, id: 'requires-plan', applyTo: ['**/plan.md'] },
  ];
  await assert.rejects(prepareVerify({ ...opts, skills }), { code: 'no-eligible-skill' });
  const result = await prepareVerify({ ...opts, skills, capabilities: ['test_runner'] });
  assert.deepEqual(
    result.plan.selectedSkills.map((x) => x.id),
    [other.id]
  );
  assert.throws(() => buildAuditInputs(result, skills), /eligible/);
});
test('verify respects trigger aliases and never selects by replay metadata', async (t) => {
  const { opts, put } = await fixture(t);
  const skills = [
    { ...other, outputKind: ['review-audit'], trigger: { phase: 'downstream', files: ['**/*'] } },
    { ...audit, applyTo: undefined, trigger: { path_patterns: ['**/plan.md'] } },
  ];
  await assert.rejects(prepareVerify({ ...opts, skills }), { code: 'no-eligible-skill' });
  await put('plan.md', 'material');
  await put(
    'saved.json',
    JSON.stringify({ selectedSkills: [{ id: audit.id, name: 'stale name' }], plannerMode: 'prune' })
  );
  const result = await prepareVerify({ ...opts, skills, planFile: 'saved.json' });
  assert.equal(result.plan.selectedSkills[0].name, audit.name);
});

test('verify sanitizes content and blocks denied aliases before dispatch', async (t) => {
  const { opts, put } = await fixture(t);
  const marker = 'ghp_' + 'a'.repeat(40);
  await put('notes.md', 'Review evidence ' + marker);
  const [input] = buildAuditInputs(await prepareVerify(opts), opts.skills);
  assert.ok(input.artifacts['review-self'].includes('Review evidence'));
  assert.ok(!JSON.stringify(input).includes(marker));
  await mkdir(join(opts.target, 'secrets'));
  await put('secrets/sample.md', 'fixture');
  await assert.rejects(
    prepareVerify({ ...opts, cliArtifacts: { 'review-self': 'secrets/sample.md' } }),
    /review-self/
  );
});
test('verify preserves skipped reasons on empty normal and replay selection', async (t) => {
  const { opts, put } = await fixture(t);
  await put('saved.json', JSON.stringify({ selectedSkills: [other] }));
  for (const planFile of [undefined, 'saved.json']) {
    await assert.rejects(prepareVerify({ ...opts, skills: [other], planFile }), {
      code: 'no-eligible-skill',
      plan: {
        selectedSkills: [],
        skippedSkills: [{ id: other.id, reasons: ['not-verify-skill'] }],
      },
    });
  }
});
test('verify rejects non-string CLI paths and invalid config paths', async (t) => {
  const { opts } = await fixture(t);
  for (const extra of [
    { cliArtifacts: { plan: { path: 'missing' } } },
    { configArtifacts: { plan: { path: 42 } } },
  ]) {
    await assert.rejects(prepareVerify({ ...opts, ...extra }), { code: 'invalid-input' });
  }
});
