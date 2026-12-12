// CE-12 / INV-10 (P1 -> P2, X06 variant). The [break] test asserts the rule as written: an AC
// whose converted evidence has a FAIL attempt carries QA_VERIFICATION_FLAKY. The candidate's wider,
// end-to-end reading (a Surefire rerun failure must reach the evidence) is recorded as an
// observation test that pins today's converter output; whether that reading is in scope is a
// decision for humans (§8).
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { convertJunitToQaEvidence } = await importTarget('src/lib/qa-evidence-junit.mjs');
const { auditQaEvidence } = await importTarget('src/lib/qa-evidence.mjs');

const convert = (body) => {
  const result = convertJunitToQaEvidence({
    junit: `<testsuite name="s" timestamp="2026-12-01T10:00:00Z"><testcase name="t">${body}</testcase></testsuite>`,
    mapping: { 'AC-1': ['t'] },
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'reports/junit.xml' },
  });
  if (!result.ok) throw new Error('precondition: the conversion failed');
  return result.evidence;
};

test('observation: Surefire flakyFailure is converted to a single PASS attempt', () => {
  const evidence = convert('<flakyFailure message="boom"/>');
  const statuses = (evidence.verification[0].attempts ?? []).map((attempt) => attempt.status);
  assert.deepEqual(statuses, ['PASS']);
});

test('[break] INV-10: a converted AC with a FAIL attempt carries QA_VERIFICATION_FLAKY', async () => {
  const evidence = convert('<flakyFailure message="boom"/>');
  const audit = await auditQaEvidence({ evidence: JSON.stringify(evidence), population: null });
  if (!audit.accepted) throw new Error('precondition: the converted evidence was rejected');
  const hasFail = (evidence.verification[0].attempts ?? []).some((a) => a.status === 'FAIL');
  if (hasFail) assert.match(JSON.stringify(audit.criteria), /QA_VERIFICATION_FLAKY/);
});
