// CE-02 / INV-08 (P2 + X07): every item the converted evidence records nowhere is named in the
// first gaps item. The control is a revision (PR 3010 head), not a test in this file.
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { convertJunitToQaEvidence } = await importTarget('src/lib/qa-evidence-junit.mjs');

test('[break] INV-08: command and exit code recorded nowhere are listed as unfilled', () => {
  const result = convertJunitToQaEvidence({
    junit: '<testsuite name="api"><testcase name="returns 200"/></testsuite>',
    mapping: { 'AC-1': ['returns 200'] },
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'reports/junit.xml' },
    command: 'npm test',
    exitCode: 0,
  });
  if (!result.ok) throw new Error('precondition: the conversion failed');
  const attempts = result.evidence.verification.flatMap((entry) => entry.attempts ?? []);
  const firstGap = result.evidence.gaps.items[0];
  if (!attempts.some((attempt) => attempt.command !== undefined)) {
    assert.match(firstGap, /\bcommand\b/, 'command is recorded nowhere but not listed');
  }
  if (!attempts.some((attempt) => attempt.exitCode !== null && attempt.exitCode !== undefined)) {
    assert.match(firstGap, /exit code/, 'exit code is recorded nowhere but not listed');
  }
});
