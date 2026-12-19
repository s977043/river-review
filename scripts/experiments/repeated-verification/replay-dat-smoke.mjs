// Run from this directory with DAT's synthetic fixture on stdin.
import { readFileSync } from 'node:fs';
import { snapshotId, toRows } from './replay-check.mjs';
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
process.stdout.write(JSON.stringify(toRows(snapshot, packets, 1, slots)));
