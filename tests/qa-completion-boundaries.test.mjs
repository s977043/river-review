import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyQaAudit } from '../src/lib/qa-completion.mjs';

// Synthetic classifier inputs only. No inference about reachability from the CLI.
test('additional completion boundaries: omitted evidence is absent', () => {
  assert.equal(classifyQaAudit(undefined).outcome, 'evidence-absent');
});

test('additional completion boundaries: retain each unresolved AC independently', () => {
  const criteria = ['AC-1', 'AC-2'].map((acId) => ({
    acId,
    verified: false,
    status: 'FAIL',
    reasonCodes: ['QA_INDEPENDENCE_UNKNOWN'],
  }));
  const result = classifyQaAudit({
    accepted: true,
    projection: { total: 2, verified: 0, unverified: 2 },
    criteria,
  });
  assert.deepEqual(result, {
    outcome: 'unconfirmed-only',
    confirmedFailures: [],
    unconfirmed: ['AC-1', 'AC-2'],
  });
});
