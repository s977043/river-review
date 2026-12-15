/**
 * API-free conformance fixtures for repeated verification (#3013).
 * Each test is one of the 20 cases listed in the issue.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import {
  REPEATED_VERIFICATION_DEFAULTS,
  compareSnapshotLedgers,
  evaluateRepeatedReview,
  validateRepeatedVerificationConfig,
} from '../src/lib/repeated-review-ledger.mjs';

const CONDITION = { instructionDigest: 'i1', skillVersion: 's1', model: 'm1', harness: 'h1' };
const SNAPSHOT = { digest: 'snap-A', condition: CONDITION };
const CONFIG = { enabled: true };
const COMPLETE = {
  llmNotExecuted: false,
  reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
};

const NULL_DEREF = {
  ruleId: 'bug',
  file: 'a.js',
  line: 10,
  severity: 'major',
  message: 'null dereference',
};

function pass(n, findings = [], overrides = {}) {
  return {
    executionId: `exec-${n}`,
    snapshotDigest: SNAPSHOT.digest,
    condition: CONDITION,
    status: 'completed',
    cached: false,
    record: COMPLETE,
    findings,
    ...overrides,
  };
}

function run(passes, extra = {}) {
  return evaluateRepeatedReview({ config: CONFIG, snapshot: SNAPSHOT, passes, ...extra });
}

describe('repeated review ledger (#3013)', () => {
  test('1. late discovery on pass 5 is retained', () => {
    const r = run([
      pass(1),
      pass(2, [], { status: 'failed' }),
      pass(3),
      pass(4),
      pass(5),
      pass(6, [NULL_DEREF]),
    ]);
    assert.equal(r.status, 'minimum-reached');
    assert.equal(r.findings.length, 1);
    assert.equal(r.findings[0].firstSeenValidPass, 5);
    assert.equal(r.findings[0].firstSeenAttempt, 6);
    assert.equal(r.excluded[0].reason, 'failed');
  });

  test('2. five clean passes keep evidence and do not claim quality', () => {
    const r = run([1, 2, 3, 4, 5].map((n) => pass(n)));
    assert.equal(r.validPassCount, 5);
    assert.equal(r.noFindingsObserved, true);
    assert.equal(r.qualityAssured, false);
    assert.equal(r.status, 'minimum-reached');
    assert.deepEqual(r.severeOpen, []);
  });

  test('3. identical finding every pass is merged with all sources kept', () => {
    const r = run([1, 2, 3, 4, 5].map((n) => pass(n, [NULL_DEREF])));
    assert.equal(r.findings.length, 1);
    assert.deepEqual(r.findings[0].sources, ['exec-1', 'exec-2', 'exec-3', 'exec-4', 'exec-5']);
    assert.equal(r.findings[0].detectionPattern, 'every-pass');
  });

  test('4. different causes at the same location stay separate', () => {
    const other = { ...NULL_DEREF, message: 'off-by-one in loop bound' };
    const r = run([pass(1, [NULL_DEREF, other])]);
    assert.equal(r.findings.length, 2);
  });

  test('5. repetition does not change a finding into a verified one', () => {
    const fp = { ...NULL_DEREF, severity: 'minor', message: 'unused variable' };
    const once = run([pass(1, [fp])]);
    const five = run([1, 2, 3, 4, 5].map((n) => pass(n, [fp, fp])));
    assert.deepEqual(five.findings[0].observedInValidPasses, [1, 2, 3, 4, 5]);
    const strip = ({ observedInValidPasses, sources, detectionPattern, occurrences, ...rest }) =>
      rest;
    assert.deepEqual(strip(five.findings[0]), strip(once.findings[0]));
    assert.deepEqual(five.severeOpen, []);
  });

  test('6. a severe finding that disappears stays open; unknown severity fails safe', () => {
    const blocker = { ...NULL_DEREF, severity: 'blocker' };
    const odd = { ...NULL_DEREF, line: 20, severity: 'weird' };
    const r = run([pass(1, [blocker, odd]), pass(2), pass(3), pass(4), pass(5)]);
    assert.deepEqual(
      r.severeOpen.map((f) => f.severity),
      ['critical', 'major']
    );
    assert.equal(r.status, 'minimum-reached');
  });

  test('7. appear/disappear/reappear in one snapshot is variance, not oscillation', () => {
    const r = run([pass(1, [NULL_DEREF]), pass(2), pass(3, [NULL_DEREF]), pass(4), pass(5)]);
    assert.equal(r.findings[0].detectionPattern, 'intermittent');
    assert.equal(r.findings.length, 1);
    const same = compareSnapshotLedgers(r, r);
    assert.equal(same.status, 'not-comparable');
  });

  test('8. LLM not executed is not counted', () => {
    const r = run([pass(1, [], { record: { llmNotExecuted: true } })]);
    assert.equal(r.validPassCount, 0);
    assert.equal(r.excluded[0].reason, 'coverage-not_executed');
  });

  test('9. timeout and partial coverage are not counted', () => {
    const partial = {
      llmNotExecuted: false,
      reviewCoverage: { status: 'partial', requiredUnits: 2, completedRequiredUnits: 1 },
    };
    const r = run([pass(1, [], { status: 'timed_out' }), pass(2, [], { record: partial })]);
    assert.equal(r.validPassCount, 0);
    assert.deepEqual(
      r.excluded.map((e) => e.reason),
      ['timed-out', 'coverage-partial']
    );
  });

  test('10. unknown coverage does not count as a completed pass', () => {
    const r = run([
      pass(1, [], { record: { llmNotExecuted: false } }),
      pass(2, [], { record: { reviewCoverage: COMPLETE.reviewCoverage } }),
      pass(3, [], {
        record: { llmNotExecuted: false, reviewCoverage: { status: 'complete' } },
      }),
      pass(4, [], {
        record: {
          llmNotExecuted: false,
          reviewCoverage: { status: 'complete', requiredUnits: 2, completedRequiredUnits: 1 },
        },
      }),
    ]);
    assert.equal(r.validPassCount, 0);
    assert.deepEqual(
      r.excluded.map((e) => e.reason),
      [
        'coverage-unknown',
        'llm-execution-unknown',
        'coverage-counts-unverified',
        'coverage-partial',
      ]
    );
  });

  test('11. duplicate execution IDs do not inflate the count', () => {
    const r = run([pass(1, [NULL_DEREF]), pass(1, [NULL_DEREF]), pass(2)]);
    assert.equal(r.validPassCount, 2);
    assert.equal(r.excluded[0].reason, 'duplicate-execution-id');
    assert.deepEqual(r.findings[0].sources, ['exec-1']);
  });

  test('11b. missing or mismatched provenance is not counted', () => {
    const r = run([
      pass(1, [], { executionId: '' }),
      pass(2, [], { condition: { ...CONDITION, model: 'm2' } }),
      pass(3, [], { condition: undefined }),
      pass(4, [], { findings: [null] }),
    ]);
    assert.equal(r.validPassCount, 0);
    assert.deepEqual(
      r.excluded.map((e) => e.reason),
      ['missing-execution-id', 'condition-mismatch', 'condition-unknown', 'malformed-findings']
    );
  });

  test('12. cached results are not new passes', () => {
    const r = run([pass(1), pass(2, [], { cached: true }), pass(3, [], { cached: undefined })]);
    assert.equal(r.validPassCount, 1);
    assert.deepEqual(
      r.excluded.map((e) => e.reason),
      ['cached-result', 'cache-status-unknown']
    );
  });

  test('13. passes on an older snapshot are not reused', () => {
    const r = run([pass(1, [], { snapshotDigest: 'snap-old' }), pass(2)]);
    assert.equal(r.validPassCount, 1);
    assert.equal(r.excluded[0].reason, 'stale-snapshot');
  });

  test('14. a regression introduced by a revision is detected', () => {
    const before = run([pass(1, [NULL_DEREF])]);
    const regression = { ...NULL_DEREF, line: 30, message: 'missing await' };
    const after = evaluateRepeatedReview({
      config: CONFIG,
      snapshot: { digest: 'snap-B', condition: CONDITION },
      passes: [pass(9, [regression], { snapshotDigest: 'snap-B' })],
    });
    const diff = compareSnapshotLedgers(before, after);
    assert.equal(diff.introduced.length, 1);
    assert.equal(diff.notObserved[0].status, 'not-observed-unverified');
    assert.equal(diff.carriesPassesForward, false);
    const disabled = evaluateRepeatedReview({ snapshot: SNAPSHOT, passes: [] });
    assert.equal(compareSnapshotLedgers(before, disabled).status, 'not-comparable');
  });

  test('15. replan advice on attempt 3 does not stop the run', () => {
    const r = run([pass(1), pass(2), pass(3)]);
    assert.equal(r.status, 'continue');
    assert.equal(r.replanSuggested, true);
    assert.equal(run([pass(1), pass(2)]).replanSuggested, false);
  });

  test('16. budget or attempt limit stops with the shortfall recorded', () => {
    const r = run([pass(1), pass(2, [], { status: 'failed' })], {
      stop: { budgetExhausted: true },
    });
    assert.equal(r.status, 'stopped-limit');
    assert.equal(r.shortfall, 4);
    const capped = evaluateRepeatedReview({
      config: { enabled: true, maximumReviewAttempts: 5 },
      snapshot: SNAPSHOT,
      passes: [1, 2, 3, 4, 5].map((n) => pass(n, [], { status: 'timed_out' })),
    });
    assert.equal(capped.status, 'stopped-limit');
    const full = [1, 2, 3, 4, 5].map((n) => pass(n));
    assert.equal(run(full, { stop: { budgetExhausted: true } }).status, 'stopped-limit');
  });

  test('16b. condition fields cannot collide or be blank', () => {
    const snapshot = {
      digest: 'snap-A',
      condition: { ...CONDITION, model: 'm|harness=x', harness: 'h' },
    };
    const forged = { ...CONDITION, model: 'm', harness: 'x|harness=h' };
    const r = evaluateRepeatedReview({
      config: CONFIG,
      snapshot,
      passes: [
        pass(1, [], { condition: forged }),
        pass(2, [], { condition: { ...CONDITION, model: ' ' } }),
      ],
    });
    assert.deepEqual(
      r.excluded.map((e) => e.reason),
      ['condition-mismatch', 'condition-unknown']
    );
  });

  test('16c. a later, more severe occurrence under the same candidate key survives', () => {
    const mild = { ...NULL_DEREF, severity: 'minor' };
    const severe = { ...NULL_DEREF, severity: 'major', oracleId: 'D1' };
    const r = run([pass(1, [mild]), pass(2), pass(3, [severe])]);
    assert.equal(r.findings.length, 1);
    assert.equal(r.severeOpen.length, 1);
    assert.deepEqual(
      r.findings[0].occurrences.map((o) => [o.validPass, o.finding.severity]),
      [
        [1, 'minor'],
        [3, 'major'],
      ]
    );
  });

  test('17. human escalation stops below the minimum', () => {
    const r = run([pass(1)], { stop: { humanEscalation: true } });
    assert.equal(r.status, 'stopped-escalated');
    assert.equal(r.shortfall, 4);
    assert.equal(run([pass(1)], { stop: { safetyStop: true } }).status, 'stopped-policy');
    assert.equal(run([pass(1)], { stop: { permissionDenied: true } }).status, 'stopped-policy');
    const full = [1, 2, 3, 4, 5].map((n) => pass(n));
    assert.equal(run(full, { stop: { humanEscalation: true } }).status, 'stopped-escalated');
  });

  test('18. resuming with replayed passes keeps evidence without double counting', () => {
    const firstHalf = [pass(1, [NULL_DEREF]), pass(2)];
    const r = run([...firstHalf, ...firstHalf, pass(3)]);
    assert.equal(r.validPassCount, 3);
    assert.equal(r.findings[0].sources.length, 1);
    assert.equal(r.excluded.length, 2);
  });

  test('19. invalid configuration is rejected safely', () => {
    for (const bad of [
      { enabled: true, minimumSuccessfulReviewPasses: 0 },
      { enabled: true, maximumReviewAttempts: 3 },
      { enabled: true, executionMode: 'enforce' },
      { enabled: 'yes' },
    ]) {
      assert.equal(validateRepeatedVerificationConfig(bad).ok, false);
      const r = evaluateRepeatedReview({ config: bad, snapshot: SNAPSHOT, passes: [pass(1)] });
      assert.equal(r.status, 'invalid-config');
      assert.equal(r.validPassCount, 0);
    }
    for (const input of [
      { passes: null },
      { stop: null },
      { snapshot: undefined },
      { snapshot: { digest: 'snap-A' } },
    ]) {
      const r = evaluateRepeatedReview({ config: CONFIG, snapshot: SNAPSHOT, ...input });
      assert.equal(r.status, 'invalid-input');
      assert.equal(r.validPassCount, 0);
    }
  });

  test('20. disabled by default leaves existing behaviour untouched', () => {
    assert.equal(REPEATED_VERIFICATION_DEFAULTS.enabled, false);
    const r = evaluateRepeatedReview({ snapshot: SNAPSHOT, passes: [pass(1)] });
    assert.equal(r.status, 'disabled');
  });
});
