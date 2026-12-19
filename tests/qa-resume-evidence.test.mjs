import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { buildQaCompletionAssessment, serializeQaArtifact } from '../src/lib/qa-completion.mjs';
import { auditQaEvidence } from '../src/lib/qa-evidence.mjs';
import { prepareQaCompletionCapability } from '../src/lib/qa-flow-wiring.mjs';

const fixtures = new URL('./fixtures/qa-evidence/', import.meta.url);
const { evidence, context } = JSON.parse(readFileSync(new URL('base.json', fixtures), 'utf8'));
const roots = Object.fromEntries(
  Object.entries(context.roots).map(([key, dir]) => [key, fileURLToPath(new URL(dir, fixtures))])
);
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Test-only Host oracle. Attempt provenance comes from a separate synthetic
// receipt, never from the audit. Matching it is not independent QA approval.
function observeResume(receipt, attempt, bytes) {
  if (bytes == null) return 'missing';
  if (!attempt || attempt !== receipt.attempt) return 'unbound';
  if (digest(bytes) !== receipt.sha256) return 'corrupt';
  const audit = JSON.parse(bytes);
  if (audit.redaction.evidence.target.subjectRevision !== receipt.head) return 'stale';
  return 'matched';
}

async function auditFor(revision) {
  const input = structuredClone(evidence);
  input.target.subjectRevision = revision;
  return auditQaEvidence({
    evidence: JSON.stringify(input),
    population: context.population,
    observed: context.observed,
    roots,
  });
}

async function prepare(store, attempt, finalAudit) {
  const purpose = 'task-completion';
  const prepared = await prepareQaCompletionCapability({
    finalAudit,
    path: `qa/${attempt}.json`,
    purpose,
    judge: {
      requirements: { total: 1, satisfied: 1, violated: 0, unverified: 0 },
      acceptanceCriteria: { total: 1, verified: 0, unverified: 1 },
      tasks: { total: 1, complete: 1, unsupportedClaims: 0 },
      evidence: ['diff', 'tests', 'tasks'].map((kind) => ({ kind, state: 'present' })),
    },
    write({ content }) {
      assert.equal(store.has(attempt), false);
      store.set(attempt, { attempt, content });
      return true;
    },
  });
  assert.equal(prepared.ok, true, prepared.message);
  const { assessment } = prepared.capability({ document: { intent: { purpose } } });
  assert.equal(assessment.state, 'UNVERIFIED');
  assert.equal(assessment.verification.acceptanceCriteria.verified, 0);
  return prepared.qaArtifact;
}

const cases = [
  ['current B', 'B', 'matched'],
  ['replayed A at identical SHA and digest', 'A', 'unbound'],
  ['unknown attempt', null, 'unbound'],
  ['other revision', 'B', 'stale', 'revision'],
  ['changed bytes', 'B', 'corrupt', 'bytes'],
  ['missing finalAudit', 'B', 'missing', 'omit'],
];

for (const [name, attempt, expected, change] of cases) {
  test(`resumed QA: ${name}`, async () => {
    const head = context.observed.head;
    const audit = await auditFor(change === 'revision' ? 'a'.repeat(40) : head);
    assert.equal(audit.accepted, true);
    assert.equal(audit.criteria[0].status, 'PASS');
    assert.equal(audit.criteria[0].verified, false);
    assert.equal(
      audit.criteria[0].reasonCodes.includes('QA_TARGET_REVISION_STALE'),
      expected === 'stale'
    );
    const receipt = { attempt: 'B', head, sha256: serializeQaArtifact(audit).sha256 };
    const store = new Map();
    const prior = await prepare(store, 'A', await auditFor(head));
    const current = await prepare(store, 'B', change === 'omit' ? null : audit);
    assert.equal(store.has('A'), true);
    assert.equal(store.has('B'), change !== 'omit');
    if (change === 'omit') {
      assert.equal(current, undefined);
    } else {
      assert.deepEqual(current, { path: 'qa/B.json', sha256: digest(store.get('B').content) });
      if (attempt === 'A') assert.equal(prior.sha256, current.sha256);
    }

    const selected = store.get(attempt ?? 'B');
    const origin = attempt === null ? null : selected?.attempt;
    const bytes = change === 'bytes' ? selected.content + ' ' : selected?.content;
    assert.equal(observeResume(receipt, origin, bytes), expected);
    if (change === 'bytes') {
      // RR compares the supplied pin to the audit, not to files on disk.
      const qaArtifact = { ...current, sha256: digest(bytes) };
      assert.throws(
        () => buildQaCompletionAssessment({ scope: 'task', audit, qaArtifact }),
        /sha256 does not match the audit result/
      );
    }
  });
}
