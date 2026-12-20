// Evaluator only. Caller authenticates reviewer identity and independence.
import { evidenceAgrees } from './vote-evidence.mjs';
import { snapshotId } from './replay-check.mjs';
const text = (value) => typeof value === 'string' && value.trim() !== '' && value.trim() === value;
const validPR = (pr) => Number.isSafeInteger(pr) && pr > 0;

// Never substitute finalHead, checkout or source for the reviewed revision.
export function inventoryRows(sources) {
  const prs = new Set();
  const ids = new Set();
  return sources.map(({ caseId, pr, status, reason }) => {
    if (status !== 'unknown' || !text(reason) || !validPR(pr))
      throw new Error('Expected unresolved inventory');
    if (!text(caseId) || prs.has(pr) || ids.has(caseId))
      throw new Error('Invalid or duplicate inventory');
    prs.add(pr);
    ids.add(caseId);
    return { caseId, pr, origin: 'real', current: 'unknown', operations: [], oracle: { reason } };
  });
}

function adjudicate(id, head, votes) {
  if (!Array.isArray(votes) || votes.length !== 2)
    return { reason: 'missing or ambiguous adjudication' };
  const [a, b] = votes;
  if (
    !Array.from(votes).every(
      (v) =>
        v?.snapshotId === id &&
        v.independent === true &&
        text(v.reviewer) &&
        text(v.rationale) &&
        typeof v.humanRequired === 'boolean' &&
        typeof v.defect === 'boolean'
    ) ||
    a.reviewer === b.reviewer
  )
    return { reason: 'unverified adjudication' };
  if (a.humanRequired !== b.humanRequired || !evidenceAgrees(a, b))
    return { reason: 'disagreement' };
  return { revision: head, independent: true, humanRequired: a.humanRequired, defect: a.defect };
}

// Synthetic controls only. Trusted split metadata contains no final examples.
export function calibrationRows(packets, holdout) {
  if (!Array.isArray(holdout) || !holdout.length) throw new Error('Invalid holdout');
  const seen = new Set();
  const roots = new Set();
  const ids = new Set();
  function register(pr, caseId, rootCauseId) {
    if (
      !validPR(pr) ||
      !text(caseId) ||
      !text(rootCauseId) ||
      seen.has(pr) ||
      ids.has(caseId) ||
      roots.has(rootCauseId)
    )
      throw new Error('Invalid cohort or duplicate');
    seen.add(pr);
    ids.add(caseId);
    roots.add(rootCauseId);
  }
  for (const row of holdout) register(row.pr, row.caseId, row.rootCauseId);
  return packets.map(({ snapshot, observation, votes = [], origin, split, rootCauseId }) => {
    const id = snapshotId(snapshot);
    const { caseId, base, head, mergeBase, pr } = snapshot;
    if (origin !== 'synthetic' || split !== 'calibration') throw new Error('Invalid cohort');
    if ([base, head, mergeBase].includes('0'.repeat(40))) throw new Error('null revision');
    register(pr, caseId, rootCauseId);
    if (observation.snapshotId !== id) throw new Error('Observation mismatch');
    const { policy, current, operations, plan, evidence } = observation;
    return {
      caseId,
      rootCauseId,
      snapshotId: id,
      pr,
      origin,
      base,
      head,
      mergeBase,
      policy,
      current,
      operations,
      plan,
      evidence: evidence?.snapshotId === id ? evidence : null,
      oracle: adjudicate(id, head, votes),
    };
  });
}
