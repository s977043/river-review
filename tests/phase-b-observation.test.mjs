import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { observe } from '../scripts/phase-b-observation.mjs';
import { buildRunProvenance, buildRunRecord } from '../src/lib/result-store.mjs';
import { deriveReviewCoverage } from '../src/lib/review-coverage.mjs';

const context = {
  pr: 42,
  head: 'a'.repeat(40),
  base: 'b'.repeat(40),
  merge: 'c'.repeat(40),
  run: 123,
  attempt: 1,
};
const sentinel = 'never-export-this-value';

function unit(id, reviewerRole = 'bug-hunter', status = 'completed') {
  return {
    id,
    kind: 'diff-chunk',
    subjects: [`src/${sentinel}.js`],
    reviewerRole,
    required: true,
    status,
    reasonCode: { failed: 'reviewer_error', timed_out: 'reviewer_timeout' }[status] ?? null,
    findingsCount: 0,
  };
}

function record({ severities = [], units = [unit('u1')], decision = 'auto-approve' } = {}) {
  const findings = severities.map((severity, i) => ({
    id: String(i),
    severity,
    message: sentinel,
  }));
  return buildRunRecord(
    {
      commitSha: context.merge,
      mergeBase: context.base,
      findings,
      reviewDebug: { promptPreview: sentinel },
      reviewCoverage: deriveReviewCoverage(
        units.map((u, i) => ({ ...u, findingsCount: i === 0 ? findings.length : 0 }))
      ),
    },
    {
      phase: 'midstream',
      decision,
      provenance: buildRunProvenance({
        commitSha: context.merge,
        dirty: false,
        env: { GITHUB_ACTIONS: 'true' },
      }),
    }
  );
}

function project(input) {
  const result = observe(Buffer.from(JSON.stringify(input)), context);
  assert.ok(!JSON.stringify(result).includes(sentinel));
  return result;
}

describe('Phase B candidate signals from persisted River Review records', () => {
  it('keeps clean runs distinct from static-only and missing coverage', () => {
    assert.deepEqual(project(record()).cases, ['no-finding']);
    for (const patch of [{ llmNotExecuted: true }, { reviewCoverage: undefined }]) {
      const result = project({ ...record(), ...patch });
      assert.deepEqual(result.cases, []);
      assert.ok(result.reason);
    }
  });

  it('separates advisory-only from mandatory findings and retains escalation', () => {
    assert.deepEqual(project(record({ severities: ['minor', 'info'] })).cases, ['advisory-only']);
    for (const severity of ['critical', 'major']) {
      const result = project(
        record({
          severities: [severity, 'minor'],
          decision: 'human-review-required',
        })
      );
      assert.ok(result.cases.includes('blocking'));
      assert.ok(result.cases.includes('human-review-required'));
      assert.ok(result.cases.includes('mixed'));
      assert.ok(!result.cases.includes('advisory-only'));
    }
  });

  for (const status of ['failed', 'timed_out']) {
    it(`records ${status} alongside partial without counting an unfinished reviewer`, () => {
      const result = project(
        record({
          units: [unit('u1'), unit('u2', 'test-gap', status)],
        })
      );
      assert.ok(result.cases.includes('partial'));
      assert.ok(result.cases.includes('timeout-or-failed'));
      assert.ok(!result.cases.includes('no-finding'));
      assert.ok(!result.cases.includes('multi-review'));
    });
  }

  it('reads a persisted escalation independently of finding count', () => {
    const result = project({ ...record(), gate: { decision: 'ESCALATE' } });
    assert.ok(result.cases.includes('human-review-required'));
  });

  it('never counts an unplanned review as a completed zero-finding run', () => {
    assert.ok(!project(record({ units: [] })).cases.includes('no-finding'));
  });

  it('never treats all files excluded as clean even if units report completion', () => {
    const input = record();
    input.reviewCoverage.fileScope = {
      selected: [],
      excluded: [{ path: `src/${sentinel}.js`, reasonCode: 'configured_exclusion' }],
    };
    assert.ok(!project(input).cases.includes('no-finding'));
  });

  it('rejects null Git object IDs in each revision field', () => {
    const raw = Buffer.from(JSON.stringify(record()));
    for (const field of ['head', 'base', 'merge']) {
      assert.throws(() => observe(raw, { ...context, [field]: '0'.repeat(40) }));
    }
  });

  it('counts distinct completed roles, not chunks or repetitions', () => {
    const two = project(record({ units: [unit('u1'), unit('u2', 'test-gap')] }));
    assert.ok(two.cases.includes('multi-review'));
    const repeated = project(record({ units: [unit('u1'), unit('u2')] }));
    assert.ok(!repeated.cases.includes('multi-review'));
  });

  it('does not promote mismatched provenance, counts, or stale summaries', () => {
    const input = record();
    for (const patch of [
      { commitSha: context.head },
      { provenance: { ...input.provenance, dirty: true } },
      { provenance: { ...input.provenance, sourceCommitSha: context.head } },
      { finalSummary: { ...input.finalSummary, findingsCount: 1 } },
      { reviewCoverage: { ...input.reviewCoverage, completedUnits: 0 } },
    ]) {
      const result = project({ ...input, ...patch });
      assert.deepEqual(result.cases, [], JSON.stringify(patch));
      assert.ok(result.reason);
    }
  });
});

it('does not turn blocked, suppressed, unexecuted or unrelated reviews into clean/advisory examples', () => {
  for (const severities of [[], ['minor']]) {
    const r = record({ severities });
    for (const patch of [
      { mergeBase: context.head },
      { mergeBase: null },
      { gate: { decision: 'NO_GO' } },
      { gate: { inputs: { strictBlock: true } } },
      { gate: { inputs: { reviewExecuted: false } } },
      { suppressedFindings: [{}] },
    ]) {
      assert.deepEqual(project({ ...r, ...patch }).cases, []);
    }
  }
});
