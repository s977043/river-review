// Offline preflight for #3061. No checkout, model invocation or grading.
import { createHash } from 'node:crypto';

const sha = (value) => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const digest = (value) => createHash('sha256').update(value).digest('hex');
function requireValid(valid, reason) {
  if (!valid) throw new Error(reason);
}
function exact(record, keys) {
  requireValid(
    Object.keys(record).length === keys.length && keys.every((k) => Object.hasOwn(record, k)),
    'unexpected or missing fields'
  );
}
export function snapshotId(s) {
  const keys = ['caseId', 'pr', 'base', 'head', 'mergeBase', 'reviewAt', 'spec', 'diffDigest'];
  exact(s, keys);
  requireValid(
    typeof s.caseId === 'string' &&
      /^C[1-9][0-9]*$/.test(s.caseId) &&
      Number.isSafeInteger(s.pr) &&
      s.pr > 0,
    'invalid source'
  );
  requireValid(
    [s.base, s.head, s.mergeBase].every(sha) && s.mergeBase !== s.head,
    'invalid revisions'
  );
  requireValid(
    typeof s.reviewAt === 'string' &&
      /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(s.reviewAt) &&
      new Date(s.reviewAt).toISOString() === s.reviewAt.replace('Z', '.000Z'),
    'invalid time'
  );
  requireValid(
    typeof s.spec === 'string' &&
      s.spec.trim() &&
      typeof s.diffDigest === 'string' &&
      /^[a-f0-9]{64}$/.test(s.diffDigest),
    'invalid specification or diff'
  );
  return digest(JSON.stringify(keys.map((k) => s[k])));
}

const routes = ['git', 'git-u0', 'unified', 'manual'];
// Receipts must come from a trusted patch application step, never from a reviewer.
export function verifyPackets(snapshot, packets) {
  snapshotId(snapshot);
  requireValid(Array.isArray(packets) && packets.length === 4, 'incomplete packet set');
  const [first] = packets;
  for (const [i, p] of packets.entries()) {
    exact(p, ['route', 'digest', 'startTree', 'endTree']);
    requireValid(
      p.route === routes[i] && typeof p.digest === 'string' && /^[a-f0-9]{64}$/.test(p.digest),
      'invalid packet'
    );
    requireValid(
      sha(p.startTree) &&
        sha(p.endTree) &&
        p.startTree !== p.endTree &&
        p.startTree === first.startTree &&
        p.endTree === first.endTree,
      'tree mismatch'
    );
  }
  requireValid(new Set(packets.map((p) => p.digest)).size === 4, 'indistinguishable routes');
  requireValid(first.digest === snapshot.diffDigest, 'diff mismatch');
  return packets.map((p) => p.digest);
}

// Join independently adjudicated DAT rows to a single ordered block.
export function toRows(snapshot, packets, repeat, slots) {
  const hashes = verifyPackets(snapshot, packets);
  requireValid(
    Number.isSafeInteger(repeat) && repeat > 0 && Array.isArray(slots) && slots.length === 6,
    'invalid block'
  );
  const blockId = snapshotId(snapshot) + '-r' + repeat;
  const rows = { A3: [], B3: [] };
  const refs = new Set();
  const runs = new Set();
  for (const [i, slot] of slots.entries()) {
    const condition = i < 3 ? 'A3' : 'B3';
    const index = i < 3 ? 0 : 1 + ((i - 3 + ((repeat - 1) % 3)) % 3);
    const { row } = slot;
    requireValid(
      slot.blockId === blockId &&
        slot.condition === condition &&
        slot.pass === (i % 3) + 1 &&
        slot.route === routes[index] &&
        slot.digest === hashes[index],
      'misaligned slot'
    );
    const missing = row.status === 'missing';
    requireValid(
      ['ok', 'timeout', 'failed', 'missing', 'uncertain'].includes(row.status) &&
        slot.attempt === (missing ? 0 : 1),
      'unsupported attempt or status'
    );
    if (missing) {
      requireValid(
        row.executionRef == null && row.evaluation == null && row.costMicros == null,
        'unexpected execution'
      );
    } else {
      requireValid(
        typeof row.executionRef === 'string' &&
          row.executionRef.trim() &&
          row.executionRef === row.executionRef.trim() &&
          !refs.has(row.executionRef),
        'invalid execution reference'
      );
      refs.add(row.executionRef);
    }
    if (row.evaluation != null) {
      const m = row.evaluation.metadata;
      requireValid(
        m.blockId === blockId &&
          m.condition === condition &&
          typeof m.runId === 'string' &&
          m.runId.trim() &&
          m.runId === m.runId.trim() &&
          !runs.has(m.runId),
        'invalid run'
      );
      runs.add(m.runId);
    }
    if (row.status === 'ok')
      requireValid(
        row.evaluation && Array.isArray(row.matches) && Array.isArray(row.falsePositives),
        'missing adjudication'
      );
    else
      requireValid(row.matches == null && row.falsePositives == null, 'unconfirmed adjudication');
    rows[condition].push(row);
  }
  return rows;
}
