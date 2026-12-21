import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:http';
import test from 'node:test';
import { runCliAsSubprocess } from '../helpers/cli.mjs';
import { compileReviewArtifactValidator } from '../helpers/schema-validator.mjs';

test('verify CLI uses a loopback provider, validates evidence and never changes its inputs', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'rr-audit-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  await writeFile(join(cwd, 'notes.md'), 'Review marker');
  await writeFile(join(cwd, 'diff.patch'), 'Diff marker');
  await writeFile(join(cwd, 'todo.md'), 'unrelated marker');
  let failuresLeft = 0;
  let finishReason = 'stop';
  let refusal = null;
  let reply = 'NO_REVIEW';
  const requests = [];
  const server = createServer(async (req, res) => {
    let data = '';
    for await (const part of req) data += part;
    requests.push(JSON.parse(data));
    if (failuresLeft > 0) {
      failuresLeft--;
      res.writeHead(503, { 'Retry-After': '0' });
      res.end();
      return;
    }
    res.end(
      JSON.stringify({
        choices: [{ finish_reason: finishReason, message: { content: reply, refusal } }],
      })
    );
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  t.after(() => server.close());
  const env = {
    RIVER_OPENAI_API_KEY: 'rr-test-key-3136',
    RIVER_OPENAI_BASE_URL: 'http://127.0.0.1:' + server.address().port,
    RIVER_OFFLINE: '0',
    RIVER_PHASE: 'upstream',
    RIVER_PLANNER_MODE: 'off',
    RIVER_OPENAI_MODEL: 'gpt-4o-mini',
    RIVER_PR_LABELS: 'fixture',
  };
  async function invoke(args) {
    const result = await runCliAsSubprocess(args, { cwd, env });
    for (const stream of [result.stdout, result.stderr])
      assert.doesNotMatch(
        stream,
        /Review marker|External marker|Diff marker|unrelated marker|rr-test-key-3136/
      );
    if (result.code === 0) assert.doesNotMatch(result.stderr, /rr-cli-verify:/);
    else assert.match(result.stderr, /rr-cli-verify:/);
    return result;
  }
  const run = (...args) =>
    invoke(['review', 'verify', '--target', cwd, '--artifact', 'review-self=notes.md', ...args]);
  const validate = compileReviewArtifactValidator();
  async function check(code, outcome, ...args) {
    const r = await run(...args);
    assert.equal(r.code, code, r.stderr);
    const a = JSON.parse(r.stdout);
    assert.ok(validate(a), JSON.stringify(validate.errors));
    assert.equal(a.debug.verifyOutcome, outcome);
    return a;
  }
  const preview = await check(0, 'not-run', '--dry-run', '--output-file', 'notes.md', '--no-write');
  await check(0, 'not-run', '--estimate', '--max-cost', '0');
  await check(1, 'not-run', '--max-cost', '0');
  assert.equal(requests.length, 0);
  assert.equal((await run('--output-file', 'notes.md')).code, 1);
  await check(1, 'not-run', '--offline');
  await check(1, 'failed');
  assert.equal(requests.length, 1);
  assert.match(requests[0].messages[1].content, /Review marker/);
  assert.doesNotMatch(requests[0].messages[1].content, /unrelated marker/);
  reply = JSON.stringify({
    findings: [
      {
        review: 'review-self',
        line: 1,
        source: 'diff',
        sourceLine: 1,
        severity: 'minor',
        message: 'Unsupported claim',
      },
    ],
  });
  await writeFile(join(cwd, 'replay.json'), JSON.stringify(preview));
  const invalid = structuredClone(preview);
  invalid.plan.selectedSkills[0].id = 'unknown-verify-skill';
  await writeFile(join(cwd, 'invalid.json'), JSON.stringify(invalid));
  const rejected = await check(1, 'not-run', '--plan', 'invalid.json');
  assert.equal(rejected.debug.reason, 'unknown-skill');
  await writeFile(join(cwd, 'invalid.json'), '{');
  await check(1, 'not-run', '--plan', 'invalid.json');
  assert.equal(requests.length, 1);

  failuresLeft = 1;
  const audit = await check(0, 'complete', '--output-file', '-', '--plan', 'replay.json');
  assert.equal(requests.length, 3);
  assert.deepEqual(requests[1], requests[2]);
  assert.deepEqual(audit.findings[0].evidence, ['review-self:1', 'diff:1']);
  const md = await run('--dry-run', '--output', 'markdown', '--output-file', 'summary.md');
  assert.equal(md.code, 0, md.stderr);
  assert.match(await readFile(join(cwd, 'summary.md'), 'utf8'), /Audit outcome: not-run/);
  assert.equal((await run('--dry-run', '--output-file', 'notes.md')).code, 1);
  assert.equal(await readFile(join(cwd, 'notes.md'), 'utf8'), 'Review marker');
  const full = await run('--output', 'markdown');
  assert.match(full.stdout, /review-self:1 \/ diff:1 Unsupported claim/);
  assert.equal(requests.length, 4);
  failuresLeft = 3;
  const exhausted = await check(1, 'failed', '--plan', 'replay.json');
  assert.equal(exhausted.status, 'error');
  assert.equal(requests.length, 6);
  assert.equal(failuresLeft, 1);
  assert.deepEqual(requests[4], requests[5]);
  failuresLeft = 0;

  reply = '{"findings":[]}';
  const clean = await check(0, 'complete');
  assert.equal(clean.status, 'ok');
  assert.deepEqual(clean.findings, []);
  assert.equal(requests.length, 7);

  reply = JSON.stringify({
    findings: [
      {
        review: 'review-self',
        omission: true,
        line: null,
        source: 'diff',
        sourceLine: 1,
        severity: 'major',
        message: 'Missing review of the change',
      },
    ],
  });
  const omission = await check(0, 'complete');
  assert.equal(Object.hasOwn(omission.findings[0], 'line'), false);
  assert.deepEqual(omission.findings[0].evidence, ['review-self:all', 'diff:1']);
  assert.equal(requests.length, 8);

  await writeFile(
    join(cwd, 'diff.patch'),
    'diff --git a/credentials.json b/credentials.json\n--- a/credentials.json\n+++ b/credentials.json\n@@ -1 +1 @@\n-old\n+new\n'
  );
  await check(1, 'not-run');
  for (const [from, to] of [
    ['secrets/data.txt', 'safe.txt'],
    ['safe.txt', 'secrets/data.txt'],
  ]) {
    await writeFile(
      join(cwd, 'diff.patch'),
      `diff --git a/${from} b/${to}\n--- a/${from}\n+++ b/${to}\n@@ -1 +1 @@\n-old\n+new\n`
    );
    await check(1, 'not-run');
  }
  assert.equal(requests.length, 8);

  reply = '{"findings":[]}';
  const normal = 'diff --git a/x b/x\n--- a/x\n+++ b/x\n@@ -1 +1 @@\n-old\n+new\n';
  for (const extra of [
    'diff --git a/secrets/data.txt b/safe.txt\nsimilarity index 100%\nrename from secrets/data.txt\nrename to safe.txt\n',
    'diff --git a/img b/credentials.json\nBinary files a/img and b/credentials.json differ\n',
  ]) {
    await writeFile(join(cwd, 'diff.patch'), normal + extra);
    await check(1, 'not-run');
    assert.equal(requests.length, 8);
  }
  await writeFile(join(cwd, 'diff.patch'), normal);
  for (const [reason, denial] of [
    ['length', null],
    ['content_filter', null],
    ['stop', 'Denied'],
  ]) {
    finishReason = reason;
    refusal = denial;
    const before = requests.length;
    await check(1, 'failed');
    assert.equal(requests.length, before + 1);
  }

  finishReason = 'stop';
  refusal = null;
  await writeFile(join(cwd, 'second.md'), 'External marker');
  for (const source of ['self', 'external', 'both']) {
    for (const diff of [normal, '']) {
      await t.test('verify matrix ' + source + ' ' + (diff ? 'normal' : 'empty'), async () => {
        await writeFile(join(cwd, 'diff.patch'), diff);
        const args = ['review', 'verify', '--target', cwd];
        const expected = { diff };
        if (source !== 'external') {
          args.push('--artifact', 'review-self=notes.md');
          expected['review-self'] = 'Review marker';
        }
        if (source !== 'self') {
          args.push('--artifact', 'review-external=second.md');
          expected['review-external'] = 'External marker';
        }
        const before = requests.length;
        const r = await invoke(args);
        assert.equal(r.code, 0, r.stderr);
        const output = JSON.parse(r.stdout);
        assert.ok(validate(output), JSON.stringify(validate.errors));
        assert.equal(output.debug.verifyOutcome, 'complete');
        assert.equal(requests.length, before + 1);
        assert.deepEqual(JSON.parse(requests.at(-1).messages[1].content), expected);
      });
    }
  }

  await t.test('verify rejects missing, unreadable and blank inputs before dispatch', async () => {
    const before = requests.length;
    const absent = await invoke(['review', 'verify', '--target', cwd]);
    assert.equal(absent.code, 1);
    assert.equal(JSON.parse(absent.stdout).debug.reason, 'no-review-input');
    await rm(join(cwd, 'notes.md'));
    await check(1, 'not-run');
    await writeFile(join(cwd, 'notes.md'), '  \n');
    await check(1, 'not-run');
    await writeFile(join(cwd, 'notes.md'), 'Review marker');
    await rm(join(cwd, 'diff.patch'));
    env.GIT_DIR = join(cwd, 'nonexistent.git');
    assert.equal((await check(1, 'not-run')).debug.reason, 'diff-unavailable');
    delete env.GIT_DIR;
    await writeFile(join(cwd, 'diff.patch'), 'Diff marker');
    assert.equal(requests.length, before);
  });
  await t.test('verify rechecks mixed and non-audit replay against the registry', async () => {
    const before = requests.length;
    const other = preview.plan.skippedSkills.find((s) => s.reasons.includes('not-verify-skill'));
    const fake = { ...preview.plan.selectedSkills[0], id: other.id };
    const plan = structuredClone(preview);
    plan.plan.selectedSkills = [fake];
    plan.plan.skippedSkills = [];
    await writeFile(join(cwd, 'mixed.json'), JSON.stringify(plan));
    assert.equal(
      (await check(1, 'not-run', '--plan', 'mixed.json')).debug.reason,
      'no-eligible-skill'
    );
    assert.equal(requests.length, before);
    plan.plan.selectedSkills.push(preview.plan.selectedSkills[0]);
    await writeFile(join(cwd, 'mixed.json'), JSON.stringify(plan));
    const mixed = await check(0, 'complete', '--plan', 'mixed.json');
    assert.deepEqual(mixed.plan.selectedSkills, preview.plan.selectedSkills);
    assert.equal(requests.length, before + 1);
    assert.deepEqual(requests.at(-1), requests[1]);
  });
  await t.test('verify writes v1 exclusively and refuses collisions without dispatch', async () => {
    const before = requests.length;
    const saved = await run('--output-file', 'audit.json');
    assert.equal(saved.code, 0, saved.stderr);
    assert.equal(saved.stdout, '');
    const raw = await readFile(join(cwd, 'audit.json'), 'utf8');
    const artifact = JSON.parse(raw);
    assert.ok(validate(artifact), JSON.stringify(validate.errors));
    assert.equal(artifact.debug.verifyOutcome, 'complete');
    assert.doesNotMatch(raw, /Review marker|Diff marker|rr-test-key-3136/);
    for (const path of ['audit.json', 'missing/file.json']) {
      const rejected = await run('--output-file', path);
      assert.equal(rejected.code, 1);
      assert.equal(rejected.stdout, '');
      assert.match(rejected.stderr, /cannot create output file/);
    }
    assert.equal(await readFile(join(cwd, 'audit.json'), 'utf8'), raw);
    assert.equal(requests.length, before + 1);
  });
  await t.test('verify reports partial success with two fixture audit skills', async () => {
    const before = requests.length;
    const root = join(cwd, 'registry');
    await mkdir(join(root, 'schemas'), { recursive: true });
    await writeFile(
      join(root, 'schemas', 'skill.schema.json'),
      await readFile(new URL('../../schemas/skill.schema.json', import.meta.url))
    );
    const skill = await readFile(
      new URL('../../skills/upstream/plangate-verification-audit/SKILL.md', import.meta.url),
      'utf8'
    );
    for (const id of ['plangate-verification-first', 'plangate-verification-second']) {
      const dir = join(root, 'skills', 'upstream', id);
      await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'SKILL.md'), skill.replaceAll('plangate-verification-audit', id));
    }
    env.RIVER_REPO_ROOT = root;
    failuresLeft = 2;
    const partial = await check(0, 'partial');
    assert.equal(partial.findings.length, 1);
    assert.equal(partial.findings[0].ruleId, 'verify-reporter');
    assert.equal(requests.length, before + 3);
    assert.deepEqual(requests[before], requests[before + 1]);
  });
});
