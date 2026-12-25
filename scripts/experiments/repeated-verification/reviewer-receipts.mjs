// Offline, evaluator-only. The host key and exercise ID come from a separate trust store.
import { createHash, verify } from 'node:crypto';
import { audit } from './calibration-audit.mjs';

const id = (value) => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,95}$/.test(value);
const hash = (data) => createHash('sha256').update(data).digest('hex');

export function receiptPayload(exercise, inventoryDigest, caseId, packetDigest, vote, receipt) {
  return Buffer.from(
    JSON.stringify([
      'rr-calibration-v1',
      exercise,
      inventoryDigest,
      caseId,
      packetDigest,
      vote.reviewer,
      hash(JSON.stringify([vote.defect, vote.humanRequired, vote.rationale, vote.evidenceIds])),
      receipt.subject,
      receipt.session,
      receipt.isolated,
      receipt.peerVisible,
      receipt.answerVisible,
    ])
  );
}

export function auditReviewers(bytes, { pin, packetPin, exercise, hostKey, roster }, receipts) {
  if (!Buffer.isBuffer(bytes)) throw new Error('expected archive bytes');
  const summary = audit(bytes, pin, packetPin);
  if (
    !id(exercise) ||
    hostKey?.type !== 'public' ||
    hostKey.asymmetricKeyType !== 'ed25519' ||
    !id(roster?.one) ||
    !id(roster?.two) ||
    roster.one === roster.two
  )
    throw new Error('invalid trust inputs');
  const { records, inventoryDigest } = JSON.parse(bytes.toString('utf8'));
  const slots = new Map();
  for (const row of records)
    for (const vote of row.ballots) slots.set(row.caseId + ':' + vote.reviewer, { row, vote });
  const sessions = new Set();
  if (!Array.isArray(receipts)) throw new Error('expected receipts');
  for (const receipt of receipts) {
    if (
      !id(receipt?.subject) ||
      !id(receipt.session) ||
      !['one', 'two'].includes(receipt.reviewer) ||
      !['C4', 'C6', 'C7'].includes(receipt.caseId) ||
      receipt.isolated !== true ||
      receipt.peerVisible !== false ||
      receipt.answerVisible !== false ||
      receipt.subject !== roster[receipt.reviewer] ||
      sessions.has(receipt.session) ||
      typeof receipt.signature !== 'string' ||
      !/^[a-f0-9]{128}$/.test(receipt.signature)
    )
      throw new Error('invalid receipt');
    const key = receipt.caseId + ':' + receipt.reviewer;
    const entry = slots.get(key);
    if (
      !entry ||
      !verify(
        null,
        receiptPayload(
          exercise,
          inventoryDigest,
          entry.row.caseId,
          entry.row.packetDigest,
          entry.vote,
          receipt
        ),
        hostKey,
        Buffer.from(receipt.signature, 'hex')
      )
    )
      throw new Error('unbound receipt');
    slots.delete(key);
    sessions.add(receipt.session);
  }
  return {
    ...summary,
    verifiedReceipts: sessions.size,
    missingReceipts: 6 - sessions.size,
    hostEvidence: sessions.size === 6 ? 'complete' : 'unknown',
  };
}
