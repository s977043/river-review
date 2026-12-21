import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/score-incident-review.mjs', import.meta.url));

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'river-incident-score-'));
  t.after(() => rmSync(dir, { recursive: true }));
  const specPath = fileURLToPath(
    new URL('./fixtures/incident-review/replay-spec.json', import.meta.url)
  );
  const judgmentsPath = join(dir, 'judgments.json');

  const run = (...args) =>
    spawnSync(process.execPath, [script, specPath, ...args], { encoding: 'utf8' });
  const template = run();
  assert.equal(template.status, 0, template.stderr);
  const worksheet = JSON.parse(template.stdout);

  function score(document, ...options) {
    writeFileSync(judgmentsPath, JSON.stringify(document));
    return run(judgmentsPath, ...options);
  }
  return { worksheet, score, run };
}

test('scores only adjudicated pairs, separates held-out cases, and flags per-case regressions', (t) => {
  const { worksheet, score } = fixture(t);
  assert.equal(worksheet.cases.length, 5);
  assert.ok(worksheet.cases.every((row) => row.kind === 'pending'));

  const judgments = new Map([
    ['defect', { kind: 'positive', baseline: 'detected', candidate: 'missed' }],
    ['control', { kind: 'negative', baseline: 'clear', candidate: 'harmful' }],
    ['timeout', { kind: 'positive', baseline: 'detected', candidate: null }],
    ['unpaired', { kind: 'positive', baseline: 'detected', candidate: 'detected' }],
  ]);
  for (const row of worksheet.cases) {
    if (judgments.has(row.caseKey)) {
      Object.assign(row, judgments.get(row.caseKey), { evidenceRef: 'synthetic-verdict' });
    }
  }

  const result = score(worksheet);
  assert.equal(result.status, 0, result.stderr);
  const { partitions, cases, requiresHumanJudgment } = JSON.parse(result.stdout);
  assert.equal(requiresHumanJudgment, true);
  assert.deepEqual(partitions.development.knownDefectRecall, {
    eligible: 3,
    notCompared: 2,
    baseline: { numerator: 1, denominator: 1, rate: 1 },
    candidate: { numerator: 0, denominator: 1, rate: 0 },
  });
  assert.deepEqual(partitions.development.detectionRegressions, ['defect']);
  assert.equal(partitions.development.pendingCount, 1);
  assert.equal(partitions.development.unpairedCount, 1);
  assert.equal(partitions.development.inconclusiveCount, 1);
  assert.equal(partitions.development.harmfulFalsePositiveRate.candidate.rate, null);
  assert.deepEqual(partitions.heldOut.newHarmfulFalsePositives, ['control']);
  assert.equal(partitions.heldOut.harmfulFalsePositiveRate.candidate.rate, 1);
  assert.equal(cases.find((row) => row.caseKey === 'unpaired').status, 'unpaired');
  assert.ok(!result.stdout.includes('synthetic-verdict'));
});

test('rejects mismatched experiments, duplicate cases, and confirmed judgments without evidence', (t) => {
  const { worksheet, score } = fixture(t);
  const row = worksheet.cases[0];
  for (const [document, expected] of [
    [{ ...worksheet, experimentKey: 'stale' }, /experimentKey/],
    [{ ...worksheet, cases: [row, row] }, /duplicate/],
    [
      { ...worksheet, cases: [{ ...row, kind: 'negative', baseline: 'clear' }] },
      /Invalid judgment/,
    ],
  ]) {
    const result = score(document);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, expected);
  }
});

test('summary shares only aggregate counts and rejects worksheet generation', (t) => {
  const { worksheet, score, run } = fixture(t);
  const invalid = run('--summary');
  assert.equal(invalid.status, 1);
  assert.equal(invalid.stdout, '');
  Object.assign(
    worksheet.cases.find((row) => row.caseKey === 'control'),
    {
      kind: 'negative',
      baseline: 'clear',
      candidate: 'harmful',
      evidenceRef: 'private-reference',
    }
  );
  const result = score(worksheet, '--summary');
  assert.equal(result.status, 0, result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.equal(summary.experimentKey, worksheet.experimentKey);
  assert.equal(summary.partitions.heldOut.newHarmfulFalsePositiveCount, 1);
  assert.equal(summary.partitions.development.knownDefectRecall.baseline.rate, null);
  assert.equal(summary.partitions.development.unpairedCount, 1);
  assert.equal(summary.requiresHumanJudgment, true);
  assert.doesNotMatch(result.stdout, /"control"|private-reference|pairingWarnings|"cases"/);
  assert.ok(
    !Object.values(summary.partitions).some((part) => Object.values(part).some(Array.isArray))
  );
});
