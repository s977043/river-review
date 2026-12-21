import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { env } from 'node:process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { snapshotId } from '../scripts/experiments/repeated-verification/replay-check.mjs';
import { evaluateShadow } from '../scripts/experiments/risk-shadow.mjs';

const controls = [
  ['field', 'add-test', true],
  ['hill', 'matched-hill-copy', false],
  ['cliff', 'protected', false],
  ['unknown', 'unmapped', false],
];
function observations() {
  const rows = controls.map(([current, op], i) => {
    const snapshot = {
      caseId: 'C' + (101 + i),
      pr: 101 + i,
      base: 'a'.repeat(40),
      mergeBase: 'a'.repeat(40),
      head: String(i + 1).repeat(40),
      reviewAt: '2026-01-01T00:00:00Z',
      spec: 'tier-control',
      diffDigest: String(5 + i).repeat(64),
    };
    return {
      ...snapshot,
      blockId: snapshotId(snapshot) + '-r1',
      origin: 'synthetic',
      operations: [op],
      current,
      policy: snapshot.base,
      plan: 'aligned',
      evidence: { revision: snapshot.head, complete: true },
    };
  });
  const [s] = evaluateShadow(rows);
  assert.deepEqual(
    s.cases.map((c) => [c.current, c.hypothesis, c.candidate]),
    controls.map(([tier, , candidate]) => [tier, tier, candidate])
  );
  assert.equal(s.n, 0);
  return s.cases
    .map(({ caseId, current }) => ({
      caseId,
      current,
      blockId: rows.find((r) => r.caseId === caseId).blockId,
    }))
    .reverse();
}
test('synthetic snapshot tiers and candidate exclusions', () => {
  observations();
});

// Point DAT_ROOT at a trusted DAT checkout with its Python CI dependencies.
test(
  'DAT #370 paired deltas by tier',
  { skip: env.DAT_ROOT === undefined ? 'requires DAT_ROOT' : false },
  () => {
    assert.ok(env.DAT_ROOT.trim());
    const script = fileURLToPath(
      new URL('../scripts/experiments/repeated-verification/tier_probe.py', import.meta.url)
    );
    const report = JSON.parse(
      execFileSync('python3.12', ['-B', script, env.DAT_ROOT], {
        input: JSON.stringify(observations()),
        encoding: 'utf8',
        timeout: 30000,
      })
    );
    // current, A3-A1, B3-A3, critical losses, tokens, synthetic micro-cost
    assert.deepEqual(report, {
      C101: ['field', 0, 0, [], 18, 60],
      C102: ['hill', 0.5, -0.5, ['b'], 18, 60],
      C103: ['cliff', 0, 0.5, [], 18, 60],
      C104: ['unknown', 0, null, null, null, 55],
    });
  }
);
