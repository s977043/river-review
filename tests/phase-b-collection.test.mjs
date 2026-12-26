import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  rmSync,
  symlinkSync,
  realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { load as parse } from 'js-yaml';
import { collect, capture } from '../scripts/phase-b-observation.mjs';

const ctx = {
  pr: 4,
  head: 'a'.repeat(40),
  base: 'b'.repeat(40),
  merge: 'c'.repeat(40),
  run: 555,
  attempt: 2,
};
test('Phase B selects a single named regular JSON and fails closed without printing its contents', (t) => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'phaseb-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'x.json');
  const check = (reason) => {
    const row = collect(dir, ctx);
    assert.equal(row.reason, reason);
    assert.deepEqual(row.cases, []);
    assert.equal(row.attempt, 2);
    assert.ok(!JSON.stringify(row).includes('PRIVATE'));
  };
  check('missing');
  writeFileSync(file, '{PRIVATE');
  check('unreadable');
  writeFileSync(file, '{"runId":"PRIVATE"}');
  check('wrong-name');
  writeFileSync(file, '{"runId":"x","body":"PRIVATE"}');
  check('unbound-record');
  symlinkSync(file, join(dir, 'y.json'));
  check('ambiguous');
  rmSync(file);
  check('unsafe-file');
});

test('Phase B stays in the opt-in PR job, advisory, with no raw payload in the longer-lived upload', () => {
  const workflow = parse(
    readFileSync(new URL('../.github/workflows/river-review.yml', import.meta.url), 'utf8')
  );
  const steps = workflow.jobs['river-review'].steps;
  const [raw, collectStep, save] = steps.slice(-3);
  assert.equal(raw.with['retention-days'], 7);
  assert.match(collectStep.if, /github.event_name == 'pull_request'/);
  assert.match(collectStep.run, /git show -s --format=%P/);
  assert.equal(save.uses, raw.uses);
  assert.equal(save.with.path, '${{ steps.phase_b.outputs.file }}');
  assert.equal(save.with['retention-days'], 30);
  assert.match(save.with.name, /github.run_attempt/);
  for (const step of [collectStep, save]) {
    assert.equal(step['continue-on-error'], true);
    assert.doesNotMatch(JSON.stringify(step), /secrets\.|github\.token/);
  }
});

test('only links a successful fresh upload with both artifact identifiers', () => {
  const env = { CAPTURE_OK: 'true', RAW_ID: '1234', RAW_DIGEST: 'sha256:' + 'd'.repeat(64) };
  for (const patch of [{ CAPTURE_OK: 'false' }, { RAW_ID: '' }, { RAW_DIGEST: 'bad' }]) {
    assert.equal(capture('absent', ctx, { ...env, ...patch }).reason, 'unconfirmed-upload');
  }
  const linked = capture('absent', ctx, env);
  assert.equal(linked.rawId, 1234);
  assert.equal(linked.rawDigest, 'd'.repeat(64));
  assert.deepEqual(linked.cases, []);
});

test('an original run produces a minimal SHA-linked observation and no source text', async (t) => {
  const { buildRunProvenance, buildRunRecord, saveRunRecord } =
    await import('../src/lib/result-store.mjs');
  const { deriveReviewCoverage } = await import('../src/lib/review-coverage.mjs');
  const dir = realpathSync(mkdtempSync(join(tmpdir(), 'phaseb-')));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const record = buildRunRecord(
    {
      commitSha: ctx.merge,
      mergeBase: ctx.base,
      findings: [],
      reviewCoverage: deriveReviewCoverage([
        {
          id: '1',
          kind: 'diff-chunk',
          subjects: ['PRIVATE'],
          reviewerRole: 'bug-hunter',
          required: true,
          status: 'completed',
          reasonCode: null,
          findingsCount: 0,
        },
      ]),
    },
    {
      decision: 'auto-approve',
      provenance: buildRunProvenance({
        commitSha: ctx.merge,
        dirty: false,
        env: { GITHUB_ACTIONS: 'true' },
      }),
    }
  );
  await saveRunRecord(record, { storeDir: dir });
  const row = capture(dir, ctx, { CAPTURE_OK: 'true', RAW_ID: '1234', RAW_DIGEST: 'd'.repeat(64) });
  assert.deepEqual(row.cases, ['no-finding']);
  assert.match(row.recordSha256, /^[a-f0-9]{64}$/);
  assert.ok(!JSON.stringify(row).includes('PRIVATE'));
});
