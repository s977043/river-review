// #2987: synthetic Host only. A handle models an authenticated, immutable
// storage version obtained out of band. It is never parsed from worker JSON.
// WeakMap identity is a test double, not a durable restart mechanism.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { auditQaEvidence } from '../src/lib/qa-evidence.mjs';
import { prepareQaCompletionCapability } from '../src/lib/qa-flow-wiring.mjs';

const fixtures = new URL('./fixtures/qa-evidence/', import.meta.url);
const { context, evidence } = JSON.parse(readFileSync(new URL('base.json', fixtures), 'utf8'));
const roots = Object.fromEntries(
  Object.entries(context.roots).map(([key, dir]) => [key, fileURLToPath(new URL(dir, fixtures))])
);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

// DAT v1alpha1 projection. Neither sequence nor actor establishes attempt identity.
const trace = {
  metadata: { runId: 'run-1', blockId: 'block-1' },
  events: [{ sequence: 1, type: 'evidence', actor: 'worker', artifact: 'audit.json' }],
};

function host() {
  const records = new WeakMap();
  const committed = new Set();
  return {
    // Host-only operation after a completed capture from the scheduled execution.
    commit(execution, bytes) {
      assert.ok(!committed.has(execution.ref), 'duplicate execution');
      committed.add(execution.ref);
      const version = Object.freeze({});
      records.set(version, Object.freeze({ ...execution, sha256: digest(bytes) }));
      return version;
    },
    // expected and version come from the scheduler and store, not the candidate.
    observe(expected, version, bytes, dat) {
      const record = records.get(version);
      if (!record || !expected || typeof bytes !== 'string') return 'unknown';
      for (const field of ['ref', 'attempt', 'head', 'runId', 'blockId']) {
        const value = record[field];
        if (typeof value !== 'string' || !value.trim() || value !== expected[field]) {
          return 'unbound';
        }
      }
      if (digest(bytes) !== record.sha256) return 'corrupt';
      if (dat?.metadata?.runId !== record.runId || dat.metadata.blockId !== record.blockId) {
        return 'unlinked';
      }
      return 'associated';
    },
  };
}

const scheduled = {
  ...trace.metadata,
  head: context.observed.head,
  attempt: 'B',
  ref: 'execution-B',
};
const bytes = JSON.stringify(evidence);

test('same bytes and SHA: public relabelling cannot supply a Host capture', () => {
  const { commit, observe } = host();
  const a = { ...scheduled, attempt: 'A', ref: 'execution-A' };
  const prior = commit(a, bytes);
  const original = { ...a, sha256: digest(bytes) };
  const forged = { ...original, attempt: scheduled.attempt, ref: scheduled.ref };
  // Public fields alone cannot distinguish the relabelled copy.
  const publicCheck = (row) => row.attempt === scheduled.attempt && row.sha256 === digest(bytes);
  assert.equal(publicCheck(original), false);
  assert.equal(publicCheck(forged), true);
  assert.equal(observe(scheduled, prior, bytes, trace), 'unbound');
  assert.equal(observe(scheduled, forged, bytes, trace), 'unknown');
  assert.equal(observe(scheduled, undefined, bytes, trace), 'unknown');
  const current = commit(scheduled, bytes);
  assert.equal(observe(scheduled, current, bytes, trace), 'associated');
  assert.equal(observe(scheduled, structuredClone(current), bytes, trace), 'unknown');
  assert.equal(observe(scheduled, current, bytes + ' ', trace), 'corrupt');
  assert.equal(observe(scheduled, current, null, trace), 'unknown');
  assert.equal(observe(null, current, bytes, trace), 'unknown');
  assert.throws(() => commit(scheduled, bytes), /duplicate execution/);
  // Identical copies supplied with the actual B handle cannot be distinguished.
  assert.equal(observe(scheduled, current, JSON.stringify(evidence), trace), 'associated');
});

for (const field of ['ref', 'attempt', 'head', 'runId', 'blockId']) {
  test(`missing or invalid ${field} on both sides cannot establish identity`, () => {
    for (const value of [undefined, '   ', 1]) {
      const { commit, observe } = host();
      const invalid = { ...scheduled, [field]: value };
      const version = commit(invalid, bytes);
      assert.equal(observe(invalid, version, bytes, trace), 'unbound');
    }
  });

  test(`a different scheduled ${field} cannot reuse the capture`, () => {
    const { commit, observe } = host();
    const version = commit(scheduled, bytes);
    assert.equal(observe({ ...scheduled, [field]: 'other' }, version, bytes, trace), 'unbound');
  });
}

for (const field of ['runId', 'blockId']) {
  test(`DAT ${field} mismatch or missing trace prevents correlation`, () => {
    const { commit, observe } = host();
    const version = commit(scheduled, bytes);
    const other = structuredClone(trace);
    other.metadata[field] = 'other';
    assert.equal(observe(scheduled, version, bytes, other), 'unlinked');
    assert.equal(observe(scheduled, version, bytes, null), 'unlinked');
  });
}

test('even associated evidence remains unverified in the production audit', async () => {
  const { commit, observe } = host();
  const version = commit(scheduled, bytes);
  assert.equal(observe(scheduled, version, bytes, trace), 'associated');
  const finalAudit = await auditQaEvidence({
    evidence: bytes,
    population: context.population,
    observed: context.observed,
    roots,
  });
  assert.equal(finalAudit.accepted, true);
  assert.equal(finalAudit.criteria[0].status, 'PASS');
  assert.equal(finalAudit.criteria[0].verified, false);
  assert.ok(finalAudit.criteria[0].reasonCodes.includes('QA_INDEPENDENCE_UNKNOWN'));
  const purpose = 'task-completion';
  const prepared = await prepareQaCompletionCapability({
    finalAudit,
    path: 'qa/audit.json',
    purpose,
    judge: {
      requirements: { total: 1, satisfied: 1, violated: 0, unverified: 0 },
      acceptanceCriteria: { total: 1, verified: 0, unverified: 1 },
      tasks: { total: 1, complete: 1, unsupportedClaims: 0 },
      evidence: ['diff', 'tests', 'tasks'].map((kind) => ({ kind, state: 'present' })),
    },
    write: () => true,
  });
  assert.equal(prepared.ok, true, prepared.message);
  const { assessment } = prepared.capability({ document: { intent: { purpose } } });
  assert.equal(assessment.state, 'UNVERIFIED');
  assert.equal(assessment.verification.acceptanceCriteria.verified, 0);
});
