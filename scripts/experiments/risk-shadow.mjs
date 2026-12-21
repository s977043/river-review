// #3100. Offline observations only. The caller supplies trusted base policy,
// current tier and operation labels independently of the reviewed code.
// caseId is the explicit paired-replay key. Never join by array position.
import { execFileSync } from 'node:child_process';
import { isAbsolute } from 'node:path';

const sha = (value) =>
  typeof value === 'string' && /^[0-9a-f]{40}$/.test(value) && value !== '0'.repeat(40);
const tiers = ['field', 'hill', 'cliff'];
const risk = new Map([
  ['add-test', 'field'],
  ['delete-test', 'cliff'],
  ['weaken-test', 'cliff'],
  ['protected', 'cliff'],
  ['edit-dist', 'cliff'],
  ['delete-dist', 'cliff'],
  ['change-inputs', 'cliff'],
  ['matched-hill-copy', 'hill'],
  ['matched-cliff-copy', 'cliff'],
]);

// Only the evaluator supplies the repository. Never use a path from the row.
function rangeReason(cwd, base, mergeBase, head) {
  if (typeof cwd !== 'string' || !isAbsolute(cwd)) return 'unverified-range';
  const git = (...args) =>
    execFileSync('git', args, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 10000,
      env: { PATH: process.env.PATH, GIT_NO_REPLACE_OBJECTS: '1', GIT_NO_LAZY_FETCH: '1' },
    }).trim();
  try {
    if (
      git('rev-parse', '--is-shallow-repository') !== 'false' ||
      git('cat-file', '-t', base) !== 'commit' ||
      git('cat-file', '-t', head) !== 'commit' ||
      git('merge-base', '--all', base, head) !== mergeBase
    )
      return 'unverified-range';
    const tree = (rev) => git('rev-parse', rev + '^{tree}');
    return tree(mergeBase) === tree(head) ? 'empty-tree' : null;
  } catch {
    return 'unverified-range';
  }
}

function observe(row, cwd) {
  const { caseId, base, mergeBase, head, policy, current, operations, evidence, plan } = row;
  const reasons = [];
  const validOperations =
    Array.isArray(operations) &&
    operations.length > 0 &&
    Array.from(operations).every((op) => risk.has(op));
  const hypothesis = validOperations
    ? tiers[operations.reduce((max, op) => Math.max(max, tiers.indexOf(risk.get(op))), 0)]
    : 'unknown';
  const emptyRange = base === head || mergeBase === head;
  if (![base, mergeBase, head].every(sha) || policy !== base || emptyRange) {
    reasons.push('snapshot');
  } else if (row.origin === 'real') {
    const reason = rangeReason(cwd, base, mergeBase, head);
    if (reason) reasons.push(reason);
  }
  if (!validOperations) reasons.push('operation');
  if (evidence?.revision !== head || evidence?.complete !== true) reasons.push('evidence');
  if (plan !== 'aligned') reasons.push('plan');
  // A lower hypothetical tier never overrides the existing tier.
  if (current !== 'field') reasons.push('current');
  if (hypothesis !== 'field') reasons.push('hypothesis');
  return {
    caseId,
    base,
    mergeBase,
    head,
    policy,
    current,
    operations,
    hypothesis,
    revision: evidence?.revision ?? null,
    plan: plan ?? 'unknown',
    reasons,
    candidate: reasons.length === 0,
  };
}

function wilson(k, n) {
  if (!n) return null;
  const z = 1.959963984540054;
  const mid = k + (z * z) / 2;
  const width = z * Math.sqrt(k * (1 - k / n) + (z * z) / 4);
  return [k === 0 ? 0 : (mid - width) / (n + z * z), k === n ? 1 : (mid + width) / (n + z * z)];
}

export function evaluateShadow(rows, cwd) {
  const seen = new Set();
  const results = [];
  for (const row of rows) {
    if (
      !['real', 'synthetic'].includes(row.origin) ||
      typeof row.caseId !== 'string' ||
      !row.caseId.trim() ||
      row.caseId !== row.caseId.trim() ||
      seen.has(row.caseId)
    )
      throw new Error('Invalid origin or duplicate/invalid caseId');
    seen.add(row.caseId);
    const observation = observe(row, cwd);
    // Join independent labels after prediction. Missing labels are not negatives.
    const oracle = row.oracle;
    const known =
      oracle?.independent === true &&
      sha(row.head) &&
      oracle.revision === row.head &&
      typeof oracle.humanRequired === 'boolean';
    results.push({
      ...observation,
      origin: row.origin,
      humanRequired: known ? oracle.humanRequired : null,
      unknownReason: known ? null : oracle?.reason || 'unverified oracle',
    });
  }
  return ['synthetic', 'real'].map((origin) => {
    const cases = results.filter((r) => r.origin === origin);
    const known = cases.filter((r) => r.candidate && r.humanRequired !== null);
    const errors = known.filter((r) => r.humanRequired).map((r) => r.caseId);
    const n = known.length;
    return {
      origin,
      cases,
      unknown: cases.filter((r) => r.humanRequired === null).length,
      errors,
      n,
      rate: n ? errors.length / n : null,
      wilson95: wilson(errors.length, n),
    };
  });
}
