// #3103. Offline contract only. Run with node --test tests/reentry.test.mjs.
// Set PLANGATE_CASE to PlanGate/docs/working/TASK-1746/reentry.md for parity.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import test from 'node:test';

const baseline = JSON.parse(String.raw`
{
  "finding": "F1",
  "severity": "high",
  "reason": "criteria",
  "before": "v1",
  "plan_hash": "v2",
  "revision": "r1",
  "affected": ["AC1", "AC2"],
  "decision": {"finding": "F1", "plan": "v2", "actor": "lead", "ref": "D2", "reviews": ["C-1", "C-2"]},
  "approval": {"plan": "v2", "actor": "human", "status": "APPROVED"},
  "checks": [
    {"id": "AC1", "input": [1,1,1,1,1,1], "expected": false},
    {"id": "AC2", "input": [6,5,4,3,2,1,1], "expected": true}
  ],
  "qa": {"plan": "v2", "revision": "r1", "decision": "D2", "results": {"AC1": false, "AC2": true}}
}
`);

function route(reason) {
  switch (reason) {
    case 'criteria':
      return 'PlanGate';
    case 'implementation':
      return 'maker';
    case 'coverage':
      return 'test-author';
    default:
      return 'unknown';
  }
}

function assess(record) {
  const { reason, before, plan_hash: plan, revision, decision, approval, qa } = record;
  if (record.exhausted) return 'BLOCKED';
  if (route(reason) === 'unknown') return 'unknown';
  const identifiers = [plan, before, revision, record.finding, record.severity];
  if (
    !identifiers.every((value) => typeof value === 'string' && value.trim()) ||
    !isDeepStrictEqual(record.affected, baseline.affected) ||
    !isDeepStrictEqual(record.checks, baseline.checks)
  )
    return 'unknown';

  const changed = before !== plan;
  if (changed !== (reason === 'criteria')) return 'replan';
  if (
    decision?.plan !== plan ||
    decision.finding !== record.finding ||
    decision.actor !== 'lead' ||
    typeof decision.ref !== 'string' ||
    !decision.ref.trim() ||
    !Array.isArray(decision.reviews) ||
    !['C-1', 'C-2'].every((stage) => decision.reviews?.includes(stage)) ||
    approval?.actor !== 'human' ||
    approval.plan !== plan ||
    approval.status !== 'APPROVED'
  )
    return 'replan';

  if (
    qa?.plan !== plan ||
    qa.revision !== revision ||
    qa.decision !== decision.ref ||
    record.affected.some((id) => typeof qa.results?.[id] !== 'boolean')
  )
    return 'unverified';
  if (record.checks.some((check) => qa.results[check.id] !== check.expected)) return 'unresolved';
  return 'ready-for-lead';
}

if (process.env.PLANGATE_CASE) {
  test('PlanGate fixture matches the local snapshot', () => {
    const source = readFileSync(process.env.PLANGATE_CASE, 'utf8');
    assert.deepEqual(JSON.parse(source.split('```json')[1].split('```')[0]), baseline);
  });
}

test('replay old count and new coverage on the same inputs', () => {
  assert.equal(route(baseline.reason), 'PlanGate');
  const results = {};
  for (const { id, input, expected } of baseline.checks) {
    results[id] = [1, 2, 3, 4, 5, 6].every((number) => input.includes(number));
    assert.equal(results[id], expected);
  }
  const old = { ...results, AC1: baseline.checks[0].input.length >= 6 };
  assert.equal(assess({ ...baseline, qa: { ...baseline.qa, results: old } }), 'unresolved');
  assert.deepEqual(results, baseline.qa.results);
  assert.equal(assess(baseline), 'ready-for-lead');
});

const { before, approval, decision, qa } = baseline;
const cases = [
  ['blank finding', { finding: ' ' }, 'unknown'],
  ['bad reviews', { decision: { ...decision, reviews: 'C-11 C-22' } }, 'replan'],
  ['absent checks', { checks: undefined }, 'unknown'],
  ['duplicate checks', { checks: [baseline.checks[0], baseline.checks[0]] }, 'unknown'],
  ['wrong finding', { finding: 'F2' }, 'replan'],
  ['missing checks', { checks: [] }, 'unknown'],
  ['old decision', { decision: { ...decision, plan: before } }, 'replan'],
  ['missing C-2', { decision: { ...decision, reviews: ['C-1'] } }, 'replan'],
  ['old approval', { approval: { ...approval, plan: before } }, 'replan'],
  ['missing approval', { approval: null }, 'replan'],
  ['agent approval', { approval: { ...approval, actor: 'agent' } }, 'replan'],
  ['same revision, old QA', { qa: { ...qa, plan: before } }, 'unverified'],
  ['other revision', { qa: { ...qa, revision: 'r0' } }, 'unverified'],
  ['broken reference', { qa: { ...qa, decision: 'D0' } }, 'unverified'],
  ['missing QA', { qa: null }, 'unverified'],
  ['missing regression', { qa: { ...qa, results: { AC1: false } } }, 'unverified'],
  ['unknown impact', { affected: [] }, 'unknown'],
  ['budget spent', { exhausted: true }, 'BLOCKED'],
];

for (const [name, patch, expected] of cases) {
  test(name, () => assert.equal(assess({ ...baseline, ...patch }), expected));
}

for (const reason of ['implementation', 'coverage']) {
  test(reason + ' repair retains the current plan', () => {
    assert.equal(route(reason), reason === 'coverage' ? 'test-author' : 'maker');
    const repair = { ...baseline, before: baseline.plan_hash, reason, revision: 'r2' };
    assert.equal(assess(repair), 'unverified');
    repair.qa = { ...qa, revision: repair.revision };
    assert.equal(assess(repair), 'ready-for-lead');
  });
}
