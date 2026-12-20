import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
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
  let retry = false;
  let reply = 'NO_REVIEW';
  const requests = [];
  const server = createServer(async (req, res) => {
    let data = '';
    for await (const part of req) data += part;
    requests.push(JSON.parse(data));
    if (retry) {
      retry = false;
      res.writeHead(503, { 'Retry-After': '0' });
      res.end();
      return;
    }
    res.end(JSON.stringify({ choices: [{ message: { content: reply } }] }));
  });
  await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
  t.after(() => server.close());
  const env = {
    RIVER_OPENAI_API_KEY: 'fixture',
    RIVER_OPENAI_BASE_URL: 'http://127.0.0.1:' + server.address().port,
    RIVER_OFFLINE: '0',
    RIVER_PHASE: 'upstream',
    RIVER_PLANNER_MODE: 'off',
    RIVER_OPENAI_MODEL: 'gpt-4o-mini',
    RIVER_PR_LABELS: 'fixture',
  };
  const run = (...args) =>
    runCliAsSubprocess(
      ['review', 'verify', '--target', cwd, '--artifact', 'review-self=notes.md', ...args],
      { cwd, env }
    );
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
  retry = true;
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
  assert.equal(requests.length, 4);
});
