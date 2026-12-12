// CE-12 / INV-10 (P1 -> P2, X06 variant), end-to-end reading: a JUnit testcase that Surefire
// records as passing on rerun after a failure keeps that failure in the converted evidence. Within
// the evidence alone the rule cannot break; whether the end-to-end reading is in scope is a
// decision for humans (§8).
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { convertJunitToQaEvidence } = await importTarget('src/lib/qa-evidence-junit.mjs');

const convert = (body) =>
  convertJunitToQaEvidence({
    junit: `<testsuite name="s" timestamp="2026-12-01T10:00:00Z"><testcase name="t">${body}</testcase></testsuite>`,
    mapping: { 'AC-1': ['t'] },
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'reports/junit.xml' },
  });

test('INV-10: a plain failure is recorded as FAIL (control for the next test)', () => {
  const result = convert('<failure message="boom"/>');
  assert.equal(result.ok, true);
  assert.equal(result.evidence.verification[0].status, 'FAIL');
});

test('INV-10: a failure Surefire reran into a pass is not dropped', () => {
  const result = convert('<flakyFailure message="boom"/>');
  assert.equal(result.ok, true);
  const statuses = [
    result.evidence.verification[0].status,
    ...(result.evidence.verification[0].attempts ?? []).map((attempt) => attempt.status),
  ];
  assert.ok(statuses.includes('FAIL'), `only ${statuses.join(', ')} is recorded`);
});
