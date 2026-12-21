import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyQaAudit } from '../src/lib/qa-completion.mjs';

test('M9: unknown independence keeps a mixed FAIL unconfirmed', () => {
  const audit = {
    accepted: true,
    projection: { total: 1, verified: 0, unverified: 1 },
    criteria: [
      {
        acId: 'M9',
        status: 'FAIL',
        verified: false,
        reasonCodes: ['QA_VERIFICATION_NOT_PASS', 'QA_INDEPENDENCE_UNKNOWN'],
      },
    ],
  };
  assert.deepEqual(classifyQaAudit(audit), {
    outcome: 'unconfirmed-only',
    confirmedFailures: [],
    unconfirmed: ['M9'],
  });
});
