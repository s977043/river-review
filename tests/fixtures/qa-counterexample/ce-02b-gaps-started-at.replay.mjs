// CE-02 (literal part) / INV-08 (P2 + X07): a start time recorded nowhere is named in the first
// gaps item. Whether a later gap that asks for --started-at is enough is a decision for humans.
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { convertJunitToQaEvidence } = await importTarget('src/lib/qa-evidence-junit.mjs');

test('INV-08 (literal): a start time recorded nowhere is named in the first gaps item', () => {
  const result = convertJunitToQaEvidence({
    junit: '<testsuite name="api"><testcase name="returns 200"/></testsuite>',
    mapping: { 'AC-1': ['returns 200'] },
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'reports/junit.xml' },
  });
  assert.equal(result.ok, true);
  const attempts = result.evidence.verification.flatMap((entry) => entry.attempts ?? []);
  assert.equal(attempts.length, 0);
  assert.match(result.evidence.gaps.items[0], /start/i, 'start time is not listed first');
});
