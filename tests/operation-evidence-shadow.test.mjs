// #3182: synthetic join and local child process. No QA or trust decision.
import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';

const fields = [
  'runId',
  'workRef',
  'repo',
  'revision',
  'planVersion',
  'acId',
  'operationId',
  'attemptId',
  'logRef',
  'sha256',
];

function complete(row) {
  return (
    fields.every(
      (key) => typeof row?.[key] === 'string' && row[key].trim() === row[key] && row[key]
    ) &&
    /^[a-f0-9]{40}$/.test(row.revision) &&
    /^[a-f0-9]{64}$/.test(row.sha256)
  );
}

// Caller supplies the expected binding independently from the observed projection.
// A matching reference says nothing about the behavior or the log's authenticity.
function observe(binding, records) {
  if (!complete(binding) || !Array.isArray(records) || !records.every(complete)) return 'unknown';
  const related = records.filter(
    (row) =>
      row.repo === binding.repo &&
      row.runId === binding.runId &&
      row.workRef === binding.workRef &&
      row.acId === binding.acId &&
      row.operationId === binding.operationId &&
      row.attemptId === binding.attemptId
  );
  if (!related.length) return 'missing';
  if (related.length > 1) return 'ambiguous';
  const [row] = related;
  if (row.planVersion !== binding.planVersion || row.revision !== binding.revision) return 'stale';
  if (row.logRef !== binding.logRef || row.sha256 !== binding.sha256) return 'mismatch';
  return 'linked';
}

const binding = Object.freeze({
  runId: 'run-2',
  workRef: 'work-2',
  repo: 'synthetic/demo',
  revision: 'a'.repeat(40),
  planVersion: 'v2',
  acId: 'AC-1',
  operationId: 'restore',
  attemptId: 'try-2',
  logRef: 'log-2',
  sha256: 'b'.repeat(64),
});

test('a matching reference remains observational even if the action failed', () => {
  assert.equal(observe(binding, [{ ...binding, status: 'FAIL' }]), 'linked');
});

for (const key of fields) {
  test('missing ' + key + ' on both sides cannot match', () => {
    const incomplete = { ...binding, [key]: undefined };
    assert.equal(observe(incomplete, [incomplete]), 'unknown');
  });
}

for (const [key, value, reason] of [
  ['repo', 'synthetic/other', 'missing'],
  ['revision', 'c'.repeat(40), 'stale'],
  ['planVersion', 'v1', 'stale'],
  ['acId', 'AC-2', 'missing'],
  ['operationId', 'save', 'missing'],
  ['attemptId', 'try-1', 'missing'],
  ['logRef', 'log-1', 'mismatch'],
  ['sha256', 'd'.repeat(64), 'mismatch'],
  ['revision', 'short', 'unknown'],
  ['sha256', ' ', 'unknown'],
]) {
  test(key + ' substitution yields ' + reason, () => {
    assert.equal(observe(binding, [{ ...binding, [key]: value }]), reason);
  });
}

test('conflicting bindings cannot be resolved by picking the first row', () => {
  const stale = { ...binding, planVersion: 'v1' };
  assert.equal(observe(binding, [binding, stale]), 'ambiguous');
  assert.equal(observe(binding, [stale, binding]), 'ambiguous');
});

for (const key of ['runId', 'workRef']) {
  test(key + ' isolates attempts even when the artifact and all other fields match', () => {
    const foreign = { ...binding, [key]: 'other' };
    assert.equal(observe(binding, [foreign]), 'missing');
    assert.equal(observe(binding, [foreign, binding]), 'linked');
    assert.equal(observe(binding, [binding, foreign]), 'linked');
  });

  test(key + ' must be present and canonical on both sides', () => {
    for (const value of [undefined, null, '', ' ', ' padded', 1]) {
      const invalid = { ...binding, [key]: value };
      assert.equal(observe(binding, [invalid]), 'unknown');
      assert.equal(observe(invalid, [binding]), 'unknown');
    }
  });
}

// Host-local shadow probe. The subject and plan are fixtures, not provenance claims.

function captureAttempt(run, exitCode) {
  const attemptId = randomUUID();
  const logRef = 'stdout/' + attemptId;
  const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
  const expected = Object.freeze({
    ...run,
    attemptId,
    logRef,
    sha256: digest(attemptId + '\n'),
  });
  // Fixed local operation. The parent owns the attempt identity and captures exit separately.
  const child = spawnSync(
    process.execPath,
    [
      '-e',
      'console.log(process.argv[1]); process.exitCode = Number(process.argv[2]);',
      attemptId,
      String(exitCode),
    ],
    { env: {}, timeout: 10000, maxBuffer: 4096 }
  );
  assert.ifError(child.error);
  assert.equal(child.signal, null);
  assert.equal(child.stderr.length, 0);
  const execution = Object.freeze({ attemptId, pid: child.pid, exitCode: child.status });
  const record = Object.freeze({ ...run, attemptId, logRef, sha256: digest(child.stdout) });
  return { expected, execution, record };
}

test('host capture keeps a failed retry distinct from a successful attempt', () => {
  const run = { ...binding, runId: randomUUID(), workRef: randomUUID(), operationId: 'echo' };
  const first = captureAttempt(run, 0);
  const retry = captureAttempt(run, 7);
  assert.notEqual(first.execution.attemptId, retry.execution.attemptId);
  for (const pair of [first, retry]) {
    assert.equal(pair.execution.attemptId, pair.record.attemptId);
    assert.equal(observe(pair.expected, [first.record, retry.record]), 'linked');
  }
  assert.equal(observe(retry.expected, [first.record]), 'missing');
  const relabeled = { ...first.record, attemptId: retry.execution.attemptId };
  assert.equal(observe(retry.expected, [relabeled]), 'mismatch');
  assert.equal(
    observe(retry.expected, [{ ...relabeled, logRef: retry.record.logRef }]),
    'mismatch'
  );
  assert.equal(observe(retry.expected, [{ ...retry.record, runId: null }]), 'unknown');
  assert.equal(observe(retry.expected, [retry.record, retry.record]), 'ambiguous');
  assert.equal(first.execution.exitCode, 0);
  assert.equal(retry.execution.exitCode, 7);
});

// Supplemental view only. The full batch observation remains authoritative.
function observeRun(expected, records) {
  if (!complete(expected) || !Array.isArray(records)) return 'unknown';
  const scoped = [];
  for (const row of records) {
    const id = row?.runId;
    if (typeof id !== 'string' || !id || id.trim() !== id) return 'unknown';
    if (id === expected.runId) scoped.push(row);
  }
  return observe(expected, scoped);
}

test('isolate missing data only across explicit run boundaries', () => {
  const foreign = { ...binding, runId: 'other', sha256: null };
  assert.equal(observe(binding, [binding, foreign]), 'unknown');
  assert.equal(observeRun(binding, [binding, foreign]), 'linked');
  assert.equal(observeRun(binding, [foreign, binding]), 'linked');
  assert.equal(observeRun(binding, [foreign]), 'missing');
  for (const runId of [null, '', ' other', binding.runId]) {
    assert.equal(observeRun(binding, [binding, { ...foreign, runId }]), 'unknown');
  }
});
