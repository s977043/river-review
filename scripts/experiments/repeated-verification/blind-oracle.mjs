// Evaluator only. Authenticate respondents outside this process.
import { createHash, randomBytes } from 'node:crypto';
import { verify } from './reserve-cases.mjs';
import { snapshotId } from './replay-check.mjs';

const digest = (value) => createHash('sha256').update(value).digest('hex');
const text = (v) => typeof v === 'string' && v.length > 0 && v.trim() === v;
const token = () => randomBytes(24).toString('hex');

// Only previously exposed calibration PRs can have real assignments.
// The private reservation never leaves this scope.
export function prepareBlind({
  bytes,
  pin,
  snapshot,
  origin,
  reviewers,
  diff,
  specification,
  checks,
}) {
  verify(bytes, pin);
  const { split, records } = JSON.parse(bytes);
  const id = snapshotId(snapshot);
  const { pr, caseId, head } = snapshot;
  if ([snapshot.base, head, snapshot.mergeBase].includes('0'.repeat(40)))
    throw new Error('null revision');
  const known = split.calibrationOnly.some((c) => c.pr === pr && c.caseId === caseId);
  if (
    records.some(
      (c) =>
        c.pr === pr ||
        [snapshot.base, snapshot.mergeBase, head].some((rev) => rev === c.head || rev === c.merge)
    ) ||
    !(origin === 'real'
      ? known
      : origin === 'synthetic' &&
        !split.calibrationOnly.some((c) => c.pr === pr || c.caseId === caseId))
  )
    throw new Error('ineligible cohort');
  if (
    typeof specification !== 'string' ||
    !specification.trim() ||
    typeof diff !== 'string' ||
    !diff.trim() ||
    digest(diff) !== snapshot.diffDigest ||
    digest(specification) !== snapshot.spec ||
    !['event', 'policy', 'noLeakage', 'rootSeparation'].every((k) => checks?.[k] === true)
  )
    throw new Error('unverified evidence');
  if (
    !Array.isArray(reviewers) ||
    reviewers.length !== 2 ||
    !Array.from(reviewers).every((r) => text(r) && /^[a-z0-9-]+$/.test(r)) ||
    reviewers[0] === reviewers[1]
  )
    throw new Error('invalid roster');
  const roster = [...reviewers];
  const tasks = roster.map(() => Object.freeze({ ticket: token(), diff, specification }));
  const submitted = new Map();
  function submit(actor, reply) {
    const index = roster.indexOf(actor);
    if (index < 0 || submitted.has(actor) || reply?.ticket !== tasks[index].ticket)
      throw new Error('invalid submission');
    const { humanRequired, defect, rationale, independent } = reply;
    const ids = reply.evidenceIds ?? [];
    if (
      !Array.isArray(ids) ||
      !Array.from(ids).every(text) ||
      new Set(ids).size !== ids.length ||
      (defect !== true && ids.length)
    )
      throw new Error('invalid evidence');
    const evidenceIds = Object.freeze([...ids].sort());
    if (
      !text(rationale) ||
      independent !== true ||
      ![humanRequired, defect].every((v) => typeof v === 'boolean' || v === null)
    )
      throw new Error('invalid response');
    submitted.set(
      actor,
      Object.freeze({
        reviewer: actor,
        evidenceIds,
        snapshotId: id,
        humanRequired,
        defect,
        rationale,
        independent,
      })
    );
  }
  function result() {
    const identity = { origin, caseId, pr, snapshotId: id, revision: head };
    const [a, b] = roster.map((r) => submitted.get(r));
    if (
      !a ||
      !b ||
      [a, b].some((v) => v.defect === null || v.humanRequired === null) ||
      a.defect !== b.defect ||
      (a.defect &&
        (!a.evidenceIds.length ||
          JSON.stringify(a.evidenceIds) !== JSON.stringify(b.evidenceIds))) ||
      a.humanRequired !== b.humanRequired
    )
      return { ...identity, status: 'unknown', votes: [] };
    if (origin === 'real')
      return {
        ...identity,
        status: 'pending-audit',
        votes: [],
        candidate: {
          defect: a.defect,
          evidenceIds: a.evidenceIds,
          humanRequired: a.humanRequired,
          reasons: [a.rationale, b.rationale],
        },
      };
    return { ...identity, status: 'agreement', votes: [a, b] };
  }
  return { tasks: Object.freeze(tasks), submit, result };
}
