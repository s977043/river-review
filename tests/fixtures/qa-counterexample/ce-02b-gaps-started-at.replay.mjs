// CE-02 (start time part) / INV-08 (P2 + X07): a start time recorded nowhere is named in the first
// gaps item. Whether a later gap that asks for --started-at is enough is a decision for humans.
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { convertJunitToQaEvidence } = await importTarget('src/lib/qa-evidence-junit.mjs');

test('[break] INV-08: a start time recorded nowhere is named in the first gaps item', () => {
  const result = convertJunitToQaEvidence({
    junit: '<testsuite name="api"><testcase name="returns 200"/></testsuite>',
    mapping: { 'AC-1': ['returns 200'] },
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'reports/junit.xml' },
  });
  if (!result.ok) throw new Error('precondition: the conversion failed');
  const attempts = result.evidence.verification.flatMap((entry) => entry.attempts ?? []);
  if (attempts.length !== 0) throw new Error('precondition: an attempt carries a start time');
  assert.match(result.evidence.gaps.items[0], /start/i, 'start time is not listed first');
});
