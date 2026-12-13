/**
 * API-free tests for the #3013 prefix evaluator (conditions A/B/C = prefixes 1/3/5).
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { evaluateRepeatedReview } from '../src/lib/repeated-review-ledger.mjs';
import { evaluateOraclePrefixes, summarizeTrials } from '../src/lib/repeated-review-eval.mjs';

const CONDITION = { instructionDigest: 'i1', skillVersion: 's1', model: 'm1', harness: 'h1' };
const SNAPSHOT = { digest: 'snap-A', condition: CONDITION };
const COMPLETE = {
  llmNotExecuted: false,
  reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
};
const ORACLE = [
  { id: 'D1', severity: 'major' },
  { id: 'D2', severity: 'minor' },
];
const D1 = { ruleId: 'bug', file: 'a.js', line: 3, message: 'null deref', oracleId: 'D1' };
const D2 = { ruleId: 'bug', file: 'a.js', line: 9, message: 'typo', oracleId: 'D2' };
const FP = {
  ruleId: 'bug',
  file: 'a.js',
  line: 5,
  message: 'bogus',
  oracleVerdict: 'false-positive',
};
const UNJUDGED = { ruleId: 'bug', file: 'b.js', line: 1, message: 'maybe' };

function ledger(perPass) {
  return evaluateRepeatedReview({
    config: { enabled: true },
    snapshot: SNAPSHOT,
    passes: perPass.map((findings, i) => ({
      executionId: `e${i + 1}`,
      snapshotDigest: 'snap-A',
      condition: CONDITION,
      status: 'completed',
      cached: false,
      record: COMPLETE,
      findings,
    })),
  });
}

describe('repeated review prefix evaluator (#3013)', () => {
  test('reports increments, severe misses and FP per prefix', () => {
    const r = evaluateOraclePrefixes({
      ledger: ledger([[FP], [], [D2, UNJUDGED], [], [D1]]),
      oracle: ORACLE,
    });
    assert.equal(r.monotonicByConstruction, true);
    assert.deepEqual(
      r.rows.map((row) => [row.prefix, row.recall, row.newValidSincePreviousPrefix]),
      [
        [1, 0, 0],
        [3, 0.5, 1],
        [5, 1, 1],
      ]
    );
    assert.deepEqual(r.rows[1].severeMisses, ['D1']);
    assert.deepEqual(r.rows[2].severeMisses, []);
    assert.equal(r.rows[2].falsePositives, 1);
    assert.equal(r.rows[2].unjudged, 1);
  });

  test('clean case has no recall and counts false positives', () => {
    const r = evaluateOraclePrefixes({ ledger: ledger([[], [FP], [], [], []]), oracle: [] });
    assert.equal(r.rows[2].recall, null);
    assert.equal(r.rows[2].falsePositives, 1);
  });

  test('an oracle id outside the oracle is not a detection', () => {
    const stray = { ...D1, oracleId: 'NOT-IN-ORACLE' };
    const r = evaluateOraclePrefixes({ ledger: ledger([[stray]]), oracle: ORACLE, prefixes: [1] });
    assert.equal(r.rows[0].recall, 0);
    assert.equal(r.rows[0].labelErrors, 1);
  });

  test('each occurrence is judged at its own prefix', () => {
    const mild = { ...D1, severity: 'minor', oracleId: undefined };
    const r = evaluateOraclePrefixes({
      ledger: ledger([[mild], [], [{ ...D1, severity: 'major' }], [], []]),
      oracle: ORACLE,
    });
    assert.deepEqual(r.rows[0].severeMisses, ['D1']);
    assert.equal(r.rows[0].unjudged, 1);
    assert.deepEqual(r.rows[1].detectedOracleIds, ['D1']);
  });

  test('prefixes beyond the valid passes are reported, not extrapolated', () => {
    const r = evaluateOraclePrefixes({ ledger: ledger([[D1], [], []]), oracle: ORACLE });
    assert.equal(r.rows[2].status, 'insufficient-passes');
  });

  test('a ledger that was not evaluated is not scored', () => {
    const disabled = evaluateRepeatedReview({ snapshot: SNAPSHOT, passes: [] });
    assert.equal(
      evaluateOraclePrefixes({ ledger: disabled, oracle: ORACLE }).status,
      'not-evaluable'
    );
  });

  test('trial spread keeps missing and non-evaluable trials visible', () => {
    const t1 = evaluateOraclePrefixes({ ledger: ledger([[D1], [], [D2], [], []]), oracle: ORACLE });
    const t2 = evaluateOraclePrefixes({ ledger: ledger([[], [], [], [], [D1]]), oracle: ORACLE });
    const t3 = evaluateOraclePrefixes({ ledger: ledger([[D1]]), oracle: ORACLE });
    const s = summarizeTrials([t1, t2, t3, { status: 'not-evaluable' }], 'recall');
    assert.equal(s.notEvaluable, 1);
    const p5 = s.prefixes.find((p) => p.prefix === 5);
    assert.deepEqual([p5.n, p5.missing, p5.min, p5.max, p5.mean], [2, 1, 0.5, 1, 0.75]);
    const p1 = s.prefixes.find((p) => p.prefix === 1);
    assert.deepEqual([p1.n, p1.min, p1.max], [3, 0, 0.5]);
  });
});
