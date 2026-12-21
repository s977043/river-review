import test from 'node:test';
import assert from 'node:assert/strict';
import { executeAudit } from '../src/lib/review-verify-execution.mjs';
const model = 'gpt-4o-mini';
const input = {
  id: 'audit',
  body: 'Audit only',
  artifacts: { 'review-self': 'a claim', diff: 'a change' },
};
const finding = {
  review: 'review-self',
  line: 1,
  source: 'diff',
  sourceLine: 1,
  message: 'Unsupported claim',
  severity: 'major',
};
const opts = { inputs: [input], phase: 'upstream', model, maxTokens: 600 };
test('verify execution validates paired evidence and clean results', async () => {
  for (const findings of [[], [finding]]) {
    const result = await executeAudit({ ...opts, call: async () => JSON.stringify({ findings }) });
    assert.equal(result.outcome, 'complete');
    assert.equal(result.findings.length, findings.length);
    if (findings.length) assert.deepEqual(result.findings[0].evidence, ['review-self:1', 'diff:1']);
  }
});
test('verify execution fails closed on NO_REVIEW, invalid or missing evidence', async () => {
  for (const reply of [
    'NO_REVIEW',
    '{}',
    'not JSON',
    '{"findings":["NO_REVIEW"],"findings":[]}',
    JSON.stringify({ findings: Array(9).fill(finding) }),
    ...[
      { omission: true },
      { sourceLine: 2 },
      { line: 0 },
      { review: 'plan' },
      { source: 'review-self' },
      { severity: 'unknown' },
    ].map((change) => JSON.stringify({ findings: [{ ...finding, ...change }] })),
  ]) {
    const result = await executeAudit({ ...opts, call: async () => reply });
    assert.equal(result.outcome, 'failed', reply);
  }
});
test('verify execution separates estimate, cap, failure and partial success', async () => {
  let calls = 0;
  const call = async () => {
    calls++;
    if (calls === 1) throw new Error('private');
    return '{"findings":[]}';
  };
  for (const extra of [
    { estimate: true, maxCost: 0 },
    { dryRun: true },
    { maxCost: 0 },
    { maxCost: 1, model: 'unpriced' },
  ]) {
    const r = await executeAudit({ ...opts, call, ...extra });
    assert.equal(r.outcome, 'not-run');
    assert.equal(Boolean(r.error), !extra.estimate && !extra.dryRun);
  }
  assert.equal(calls, 0);
  const r = await executeAudit({ ...opts, inputs: [input, { ...input, id: 'second' }], call });
  assert.equal(calls, 2);
  assert.equal(r.outcome, 'partial');
  assert.equal(r.findings[0].severity, 'info');
  assert.equal(r.skipped[0].id, 'audit');
  assert.ok(!JSON.stringify(r).includes('private'));
});

test('verify execution reserves retries without rounding down USD', async () => {
  let calls = 0;
  const call = async () => {
    calls++;
    return '{"findings":[]}';
  };
  const r = await executeAudit({ ...opts, estimate: true, call });
  const { inputTokens, outputTokens } = r.cost;
  const raw = (inputTokens * 0.00015 + outputTokens * 0.0006) / 1000;
  const capped = await executeAudit({ ...opts, call, maxCost: raw - 1e-10 });
  assert.equal(capped.error, 'budget');
  assert.equal(calls, 0);
  const ok = await executeAudit({ ...opts, call, maxCost: raw + 1e-10 });
  assert.equal(ok.outcome, 'complete');
  assert.equal(calls, 1);
});
