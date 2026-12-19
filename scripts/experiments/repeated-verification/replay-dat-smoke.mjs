// Run from this directory with DAT's synthetic fixture on stdin.
import { joinLedger } from './replay-ledger.mjs';
import { readFileSync } from 'node:fs';
import { snapshotId } from './replay-check.mjs';
const fixture = JSON.parse(readFileSync(0, 'utf8'));
const snapshot = {
  caseId: 'C1',
  pr: 1,
  base: '1'.repeat(40),
  head: '2'.repeat(40),
  mergeBase: '3'.repeat(40),
  reviewAt: '2026-01-01T00:00:00Z',
  spec: 'fixture',
  diffDigest: '4'.repeat(64),
};
const packets = ['git', 'git-u0', 'unified', 'manual'].map((route, i) => ({
  route,
  digest: String(i + 4).repeat(64),
  startTree: 'a'.repeat(40),
  endTree: 'b'.repeat(40),
}));
const blockId = snapshotId(snapshot) + '-r1';
const slots = ['A3', 'B3'].flatMap((condition) =>
  fixture[condition].map((row, i) => {
    const { route, digest } = packets[condition === 'A3' ? 0 : i + 1];
    row.evaluation.metadata.blockId = blockId;
    return { condition, pass: i + 1, attempt: 1, blockId, route, digest, row };
  })
);
// Synthetic execution evidence only. Production callers must supply real pass records.
const condition = {
  instructionDigest: 'fixture',
  skillVersion: '1',
  model: 'fixture',
  harness: 'fixture',
};
const passes = slots.map(({ condition: name, pass: slot, route, digest, row }) => ({
  condition: name,
  slot,
  route,
  digest,
  blockId,
  runId: row.evaluation.metadata.runId,
  pass: {
    snapshotDigest: snapshotId(snapshot),
    executionId: row.executionRef,
    condition,
    cached: false,
    status: 'completed',
    findings: [{ title: 'fixture', severity: 'major', file: 'demo.js', line: 1 }],
    record: {
      llmNotExecuted: false,
      reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
    },
  },
}));
const { rows, ledgers } = joinLedger(snapshot, packets, 1, slots, condition, passes);
for (const l of Object.values(ledgers)) {
  if (l.validPassCount !== 3 || l.findings.length !== 1 || l.findings[0].occurrences.length !== 3)
    throw new Error('unexpected ledger aggregation');
}
process.stdout.write(JSON.stringify(rows));
