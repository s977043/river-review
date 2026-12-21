// #3012: public, synthetic calibration only. Contract §13 and §3.4.1.
// Keep the expected answers independent of the converter's sorting and status reducer.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convertJunitToQaEvidence } from '../src/lib/qa-evidence-junit.mjs';

const early = '2026-01-01T09:00:00+09:00'; // 00:00 UTC
const late = '2026-01-01T01:00:00Z';
const fallback = '2026-01-01T00:30:00Z';

const times = [
  // Suite A, suite B, earliest without fallback, earliest with fallback.
  [early, late, early, early],
  [early, null, null, early],
  [null, late, null, fallback],
  [null, null, null, fallback],
];

const outcomes = {
  PASS: '',
  SKIP: '<skipped/>',
  FAIL: '<failure/>',
};
const expectedStatus = {
  PASS: { PASS: 'PASS', SKIP: 'SKIP', FAIL: 'FAIL' },
  SKIP: { PASS: 'SKIP', SKIP: 'SKIP', FAIL: 'FAIL' },
  FAIL: { PASS: 'FAIL', SKIP: 'FAIL', FAIL: 'FAIL' },
};

function suite(name, time, status) {
  const stamp = time ? ` timestamp="${time}"` : '';
  return `<testsuite name="${name}"${stamp}><testcase name="${name}">${outcomes[status]}</testcase></testsuite>`;
}

for (const [a, b, without, withFallback] of times) {
  for (const useFallback of [false, true]) {
    test(`JUnit calibration: A=${a}, B=${b}, fallback=${useFallback}`, () => {
      for (const left of Object.keys(outcomes)) {
        for (const right of Object.keys(outcomes)) {
          const status = expectedStatus[left][right];
          const start = useFallback ? withFallback : without;
          const junit = `<testsuites>${suite('a', a, left)}${suite('b', b, right)}</testsuites>`;
          for (const names of [
            ['a', 'b'],
            ['b', 'a'],
          ]) {
            const label = `a=${left}, b=${right}, mapping=${names.join(',')}`;
            const result = convertJunitToQaEvidence({
              junit,
              mapping: { 'AC-1': names },
              repository: 'owner/name',
              subjectRevision: 'a'.repeat(40),
              artifact: { root: 'repository', path: 'reports/junit.xml' },
              ...(useFallback ? { startedAt: fallback } : {}),
              exitCode: 0,
            });
            assert.equal(result.ok, true, label);
            const [row] = result.evidence.verification;
            const first = result.evidence.gaps.items[0];
            assert.equal(row.status, status, label);
            if (status !== 'SKIP' && start === null) {
              assert.equal(row.attempts, undefined, label);
              assert.match(first, /Missing startedAt for 1 AC\. Supply --started-at/, label);
            } else {
              assert.doesNotMatch(first, /Missing startedAt/, label);
              if (status === 'SKIP') {
                assert.equal(row.attempts, undefined, label);
                continue;
              }
              assert.equal(row.attempts?.length, 1, label);
              assert.equal(row.attempts[0].startedAt, start, label);
              assert.equal(row.attempts[0].exitCode, 0, label);
            }
          }
        }
      }
    });
  }
}
