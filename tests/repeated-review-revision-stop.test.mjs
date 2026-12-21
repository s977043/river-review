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
    cached: row.allCached === true || row.cachedAttempt === index + 1,
    record: {
      llmNotExecuted: false,
      reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
    },
    findings: [],
  }));
  const fifth = passes.filter((pass) => !pass.cached)[4];
  if (row.late && fifth) fifth.findings.push(row.late);
  return evaluateRepeatedReview({
    config: { enabled: true },
    snapshot: { digest, condition },
    passes,
    stop: row.stop,
  });
}

// Count completed observations, including the first baseline for a cause.
// Progress starts a new baseline. Three observations span two unchanged
// transitions. Retries within a snapshot never add a transition.
function replay(rows, stopAfterObservations = Infinity) {
  let previous;
  let streak = 0;
  let passes = 0;
  const discoveries = new Set();
  for (const [index, row] of rows.entries()) {
    const iteration = index + 1;
    const result = ledger(row, iteration);
    passes += result.validPassCount;
    const priorCount = discoveries.size;
    // Cross-revision identity comes from the synthetic oracle. A missing
    // observation does not prove resolution or make a recurrence new.
    for (const { finding } of result.severeOpen) {
      assert.ok(finding.evidenceId);
      discoveries.add(finding.evidenceId);
    }
    const finish = (reason) => ({ reason, iteration, passes, additional: discoveries.size });
    if (result.status === 'stopped-limit') {
      return finish(row.stop?.budgetExhausted ? 'BLOCKED:budget' : 'BLOCKED:attempts');
    }
    if (result.status === 'stopped-policy') return finish('BLOCKED:policy');
    if (result.status === 'stopped-escalated') return finish('BLOCKED:escalated');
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
    if (streak >= stopAfterObservations) return finish('BLOCKED:stagnation');
  }
  throw new Error('fixture ended before terminal observation');
}

const a = { root: 'A' };
const fixed = { fixed: true };
const late = {
  ...open.findings[0],
  evidenceId: 'second',
  ruleId: 'other',
  message: 'second independent defect',
};

test('three unresolved observations can hide a fifth-pass critical finding and a later fix', () => {
  const rows = [a, a, a, { root: 'B', late }, fixed];
  assert.deepEqual(replay(rows), { reason: 'converged', iteration: 5, passes: 25, additional: 1 });
  assert.deepEqual(replay(rows, 3), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 0,
  });
});

test('unchanged unresolved cause remains blocked with either stopping rule', () => {
  const rows = Array(5).fill(a);
  assert.equal(replay(rows).reason, 'BLOCKED:limit');
  assert.equal(replay(rows, 3).reason, 'BLOCKED:stagnation');
});

for (const [name, third] of Object.entries({
  'different cause on the same line': { root: 'B' },
  'unknown cause': {},
  'new evidence or improvement': { ...a, progress: true },
  'late critical evidence': { ...a, late },
})) {
  test(name + ' interrupts the streak and permits resolution at the cap', () => {
    const rows = [a, a, third, a, fixed];
    assert.equal(replay(rows, 3).reason, 'converged');
    assert.deepEqual(replay(rows, 3), replay(rows));
  });
}

for (const [reason, third] of Object.entries({
  continue: { attempts: 4 },
  'BLOCKED:budget': { attempts: 4, stop: { budgetExhausted: true } },
  'BLOCKED:policy': { stop: { safetyStop: true } },
  'BLOCKED:escalated': { stop: { humanEscalation: true } },
  'BLOCKED:design': { design: true },
})) {
  test(reason + ' takes precedence over a potential third observation', () => {
    assert.equal(replay([a, a, { ...a, ...third }], 3).reason, reason);
  });
}

test('fifth-pass critical evidence prevents convergence at the revision limit', () => {
  assert.equal(replay([a, a, { root: 'B' }, a, { fixed: true, late }], 3).reason, 'BLOCKED:limit');
});

test('distinct late findings count separately and repeated evidence counts once', () => {
  const another = { ...late, evidenceId: 'third', ruleId: 'third', message: 'third defect' };
  assert.equal(replay([{ late }, { late }, { late: another }, fixed]).additional, 2);
});

test('repeating the same evidence does not imply progress', () => {
  const row = { ...a, late };
  assert.deepEqual(replay([row, row, row], 3), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 1,
  });
});

test('five attempts with one cached result cannot trigger a third completed revision', () => {
  const third = { ...a, cachedAttempt: 2 };
  assert.deepEqual(replay([a, a, third], 3), {
    reason: 'continue',
    iteration: 3,
    passes: 14,
    additional: 0,
  });
});

test('a retry within one revision restores the minimum without adding a revision', () => {
  const third = { ...a, cachedAttempt: 2, attempts: 6 };
  assert.deepEqual(replay([a, a, third], 3), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 0,
  });
});

test('attempt exhaustion and budget exhaustion are distinct unresolved stops', () => {
  const exhausted = { ...a, attempts: 8, allCached: true };
  assert.equal(replay([a, a, exhausted], 3).reason, 'BLOCKED:attempts');
  const budget = { ...a, stop: { budgetExhausted: true } };
  assert.equal(replay([a, a, budget], 3).reason, 'BLOCKED:budget');
});

test('a fix before the cap avoids a needless interruption without a late discovery', () => {
  const rows = [a, a, a, fixed];
  assert.deepEqual(replay(rows), {
    reason: 'converged',
    iteration: 4,
    passes: 20,
    additional: 0,
  });
  assert.equal(replay(rows, 3).reason, 'BLOCKED:stagnation');
});

test('late critical evidence appears only on valid pass five, including after a retry', () => {
  for (const cachedAttempt of [undefined, 2, 5]) {
    const attempts = cachedAttempt ? 6 : 5;
    const row = { late, cachedAttempt };
    const prefix = ledger({ ...row, attempts: attempts - 1 }, 4);
    assert.equal(prefix.validPassCount, 4);
    assert.deepEqual(prefix.severeOpen, []);
    const result = ledger({ ...row, attempts }, 4);
    assert.equal(result.severeOpen.length, 1);
    const [finding] = result.severeOpen;
    assert.equal(finding.severity, 'critical');
    assert.equal(finding.firstSeenValidPass, 5);
    assert.equal(finding.firstSeenAttempt, attempts);
    assert.deepEqual(finding.observedInValidPasses, [5]);
  }
});

test('moving the same evidence across lines does not restart the streak', () => {
  const rows = [42, 43, 44].map((line) => ({ ...a, late: { ...late, line } }));
  assert.deepEqual(replay([...rows, fixed], 3), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 1,
  });
});

test('different evidence with identical candidate keys restarts the streak', () => {
  const first = { ...a, late };
  const next = { ...a, late: { ...late, evidenceId: 'independent' } };
  assert.equal(
    ledger(first, 1).severeOpen[0].candidateKey,
    ledger(next, 3).severeOpen[0].candidateKey
  );
  assert.deepEqual(replay([first, first, next, fixed], 3), {
    reason: 'converged',
    iteration: 4,
    passes: 20,
    additional: 2,
  });
});

test('three unchanged transitions require four observations of the same cause', () => {
  assert.equal(replay([a, a, a, fixed], 4).reason, 'converged');
  assert.deepEqual(replay([a, a, a, a, fixed], 4), {
    reason: 'BLOCKED:stagnation',
    iteration: 4,
    passes: 20,
    additional: 0,
  });
});

test('unconfirmed disappearance and reappearance count as one discovery', () => {
  const rows = [{ ...a, late }, a, { ...a, late }, fixed];
  assert.deepEqual(replay(rows, 3), {
    reason: 'BLOCKED:stagnation',
    iteration: 3,
    passes: 15,
    additional: 1,
  });
  assert.equal(replay(rows).additional, 1);
});
