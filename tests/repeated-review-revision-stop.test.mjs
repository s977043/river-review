// #3013: synthetic counterfactual only. No caller policy or gate changes.
// Each row is one revision. Root labels and resolution are fixture oracles,
// never inferred from finding text, line numbers or a missing observation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  decideLoopAction,
  LOOP_ACTIONS,
} from '../examples/loop-reference-agent/reference-loop.mjs';
import { evaluateRepeatedReview } from '../src/lib/repeated-review-ledger.mjs';

function artifact(name) {
  return JSON.parse(
    readFileSync(
      new URL(`./fixtures/loop-reference-agent/artifact-${name}.json`, import.meta.url),
      'utf8'
    )
  );
}
const open = artifact('revise');
const resolved = artifact('converged');
const condition = {
  instructionDigest: 'same',
  skillVersion: 'fixture',
  model: 'mock',
  harness: 'offline',
};

function ledger(row, iteration) {
  const digest = 'revision-' + iteration;
  const passes = Array.from({ length: row.attempts ?? 5 }, (_, index) => ({
    executionId: digest + '-' + index,
    snapshotDigest: digest,
    condition,
    status: 'completed',
    cached: false,
    record: {
      llmNotExecuted: false,
      reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
    },
    findings: index === 4 && row.late ? [row.late] : [],
  }));
  return evaluateRepeatedReview({
    config: { enabled: true },
    snapshot: { digest, condition },
    passes,
    stop: row.stop,
  });
}

// Compare the existing caller with one hypothetical interruption after
// three consecutive completed revisions with the same unresolved cause.
function replay(rows, shadow = false) {
  let previous;
  let streak = 0;
  let passes = 0;
  const discoveries = new Set();
  for (const [index, row] of rows.entries()) {
    const iteration = index + 1;
    const result = ledger(row, iteration);
    passes += result.validPassCount;
    const priorCount = discoveries.size;
    for (const item of result.severeOpen) discoveries.add(item.candidateKey);
    const finish = (reason) => ({ reason, iteration, passes, additional: discoveries.size });
    if (result.status !== 'minimum-reached') return finish(result.status);
    if (row.design) return finish('BLOCKED:design');
    const { action } = decideLoopAction({
      artifact: row.fixed && !result.severeOpen.length ? resolved : open,
      iteration,
    });
    if (action === LOOP_ACTIONS.STOP_CONVERGED) return finish('converged');
    if (action === LOOP_ACTIONS.STOP_MAX_ITERATIONS) return finish('BLOCKED:limit');
    assert.equal(action, LOOP_ACTIONS.REVISE);
    streak =
      row.root && row.root === previous && !row.progress && discoveries.size === priorCount
        ? streak + 1
        : 1;
    previous = row.root;
    if (shadow && streak >= 3) return finish('BLOCKED:stagnation');
  }
  throw new Error('fixture ended before terminal observation');
}

const a = { root: 'A' };
const fixed = { fixed: true };
const late = { ...open.findings[0], ruleId: 'other', message: 'second independent defect' };

test('three stalled revisions can hide a fifth-pass critical finding and a later fix', () => {
  const rows = [a, a, a, { root: 'B', late }, fixed];
  assert.deepEqual(replay(rows), { reason: 'converged', iteration: 5, passes: 25, additional: 1 });
  assert.deepEqual(replay(rows, true), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 0,
  });
});

test('unchanged unresolved cause remains blocked with either stopping rule', () => {
  const rows = Array(5).fill(a);
  assert.equal(replay(rows).reason, 'BLOCKED:limit');
  assert.equal(replay(rows, true).reason, 'BLOCKED:stagnation');
});

for (const [name, third] of Object.entries({
  'different cause on the same line': { root: 'B' },
  'unknown cause': {},
  'new evidence or improvement': { ...a, progress: true },
  'late critical evidence': { ...a, late },
})) {
  test(name + ' interrupts the streak and permits resolution at the cap', () => {
    const rows = [a, a, third, a, fixed];
    assert.equal(replay(rows, true).reason, 'converged');
    assert.deepEqual(replay(rows, true), replay(rows));
  });
}

for (const [reason, third] of Object.entries({
  continue: { attempts: 4 },
  'stopped-limit': { attempts: 4, stop: { budgetExhausted: true } },
  'stopped-policy': { stop: { safetyStop: true } },
  'stopped-escalated': { stop: { humanEscalation: true } },
  'BLOCKED:design': { design: true },
})) {
  test(reason + ' takes precedence over a potential third repeat', () => {
    assert.equal(replay([a, a, { ...a, ...third }], true).reason, reason);
  });
}

test('fifth-pass critical evidence prevents convergence at the revision limit', () => {
  assert.equal(
    replay([a, a, { root: 'B' }, a, { fixed: true, late }], true).reason,
    'BLOCKED:limit'
  );
});

test('distinct late findings count separately and repeated evidence counts once', () => {
  const another = { ...late, ruleId: 'third', message: 'third defect' };
  assert.equal(replay([{ late }, { late }, { late: another }, fixed]).additional, 2);
});

test('repeating the same evidence does not imply progress', () => {
  const row = { ...a, late };
  assert.deepEqual(replay([row, row, row], true), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 1,
  });
});
