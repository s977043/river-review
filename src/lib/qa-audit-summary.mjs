// The short stderr summary `river run --qa-audit-output` prints after the audit is written:
// the reason codes the audit found, and one next step per code. It reads the audit result only
// (AC ids there are already redacted or aliased), so it adds nothing the audit file does not hold.
// The reason codes and their handling are owned by `QA_REASON_CODES` (src/lib/qa-evidence.mjs) and
// §12 of docs/development/qa-evidence-contract.md.
import { QA_REASON_CODES } from './qa-evidence.mjs';

const TOP_CODES = 5;
const TOP_AC_IDS = 3;

// Codes the evidence cannot clear in this version: no host path supplies a confirmed AC list or
// independence (§4.1, §9). Listed last, after the record-only codes.
const HOST_ONLY_CODES = new Set(['QA_AC_POPULATION_UNKNOWN', 'QA_INDEPENDENCE_UNKNOWN']);

export const QA_AUDIT_NEXT_STEPS = Object.freeze({
  QA_TARGET_EXPECTED_MISSING: 'Add acceptanceCriteria[].expected.value for the AC.',
  QA_TARGET_EXPECTED_SOURCE_MISSING:
    'Set acceptanceCriteria[].expected.source (sourced, reproduced or derived).',
  QA_TARGET_EXPECTED_SOURCE_UNRESOLVED:
    'Point expected.sourceRef at an artifacts.refs id whose file resolves with a matching sha256.',
  QA_TARGET_EXPECTED_DERIVED:
    'Take the expected value from a source that existed before the change (source: sourced).',
  QA_TARGET_EXPECTED_REPRODUCED:
    'Take the expected value from a source that existed before the change (source: sourced).',
  QA_TARGET_EXPECTED_SOURCE_UNTRUSTED:
    'The host must trust the source. Changing the source label cannot establish trust.',
  QA_TARGET_EXPECTED_MISMATCH: "Make expected.value match the confirmed AC list's expected result.",
  QA_TARGET_REVISION_STALE:
    'Re-run QA on the current HEAD and set target.subjectRevision to `git rev-parse HEAD`.',
  QA_TARGET_REVISION_UNOBSERVED:
    'Commit or revert the tracked changes (revision.changedFiles in the audit) and re-run QA.',
  QA_EXECUTION_RUNNER_MISSING: 'Set execution.runner.',
  QA_EXECUTION_COMMAND_MISSING: 'Record attempts[].command for every attempt.',
  QA_EXECUTION_EXIT_CODE_UNKNOWN:
    'Record attempts[].exitCode from the command itself, not through a pipe.',
  QA_EXECUTION_EXIT_CODE_MISMATCH:
    "Make each attempt's status agree with its exitCode (0 for PASS, non-zero for FAIL).",
  QA_ENVIRONMENT_INCOMPLETE: 'Set environment.os.',
  QA_VERIFICATION_AC_MISSING: 'Add a verification[] result for the AC (it counts as NOT_RUN).',
  QA_VERIFICATION_BASIS_MISSING:
    'Set basis (verified or explore) on a PASS or FAIL result or subcase; remove it from a SKIP or NOT_RUN one.',
  QA_VERIFICATION_ATTEMPTS_EMPTY: 'Record at least one attempt for a PASS or FAIL result.',
  QA_VERIFICATION_REASON_MISSING: 'Set notRunReason on the SKIP or NOT_RUN result.',
  QA_CONTROL_MISSING: 'Run the check on the revision before the change and record it in controls.',
  QA_CONTROL_PASSED:
    'The control passed before the change: check that the verification detects the change.',
  QA_CONTROL_SAME_REVISION:
    'Run the control on the revision before the change, not on target.subjectRevision.',
  QA_CONTROL_LOG_UNRESOLVED:
    "Keep the control's logRef file in place, with a matching sha256, until the audit runs.",
  QA_VERIFICATION_NOT_PASS:
    'The result is FAIL, SKIP or NOT_RUN: fix the cause and re-run, or keep it as an open item.',
  QA_VERIFICATION_EXPLORE_ONLY:
    'Replace the observation with an assertion-backed check (basis: verified).',
  QA_VERIFICATION_ASSERTIONS_MISSING:
    'Record assertions with total >= 1 and passed = total on every attempt; keep null if the runner reports no count.',
  QA_VERIFICATION_FLAKY:
    'An attempt failed before a later pass: fix the flake and re-run until every attempt passes.',
  QA_ARTIFACT_HASH_MISMATCH:
    'Recompute artifacts.refs[].sha256 from the file as it is now, or restore the file.',
  QA_ARTIFACT_UNRESOLVED:
    'Keep the file under its root until the audit runs (--qa-artifacts for root: artifacts; macOS 11+ only).',
  QA_ARTIFACT_TOO_LARGE: 'Bring the artifact under the size limit, for example by splitting it.',
  QA_AC_POPULATION_UNKNOWN:
    'Nothing to fix in the evidence: this version supplies no confirmed AC list.',
  QA_INDEPENDENCE_UNKNOWN:
    'Nothing to fix in the evidence: this version has no path that establishes independence.',
});

/** The next step for `code`; a code without an entry gets the generic line. */
export function qaAuditNextStep(code) {
  return Object.hasOwn(QA_AUDIT_NEXT_STEPS, code)
    ? QA_AUDIT_NEXT_STEPS[code]
    : `See ${code} in the reason code table (§12) of the QA evidence contract.`;
}

const CONTRACT_ORDER = Object.keys(QA_REASON_CODES);
const rank = (code) => {
  const index = CONTRACT_ORDER.indexOf(code);
  return index === -1 ? CONTRACT_ORDER.length : index;
};
const handling = (code) => QA_REASON_CODES[code] ?? 'unknown';
// 'record' is a §12 handling value of QA_REASON_CODES, not a reason code; no constant names it.
const isRecord = (code) => handling(code) === 'record'; // vocab-literal-ignore
const tier = (code) => (HOST_ONLY_CODES.has(code) ? 2 : isRecord(code) ? 1 : 0);

function addHit(hits, code, id) {
  if (!hits.has(code)) hits.set(code, { code, count: 0, ids: [] });
  const hit = hits.get(code);
  if (id === undefined) hit.count += 1;
  else if (!hit.ids.includes(id)) {
    hit.ids.push(id);
    hit.count += 1;
  }
}

function collectHits(audit) {
  const hits = new Map();
  if (audit.accepted !== true) {
    // Violation paths come from the unredacted evidence, so only the codes are counted.
    for (const violation of Array.isArray(audit.violations) ? audit.violations : []) {
      addHit(hits, violation.code);
    }
    return hits;
  }
  for (const criterion of Array.isArray(audit.criteria) ? audit.criteria : []) {
    const id = String(criterion.acId);
    const codes = [
      ...(criterion.reasonCodes ?? []),
      ...(criterion.records ?? []),
      ...(criterion.subcases ?? []).flatMap((subcase) => subcase.records ?? []),
    ];
    for (const code of codes) addHit(hits, code, id);
  }
  return hits;
}

function hitLine(hit, accepted) {
  const head = `  ${hit.code} [${handling(hit.code)}]`;
  if (!accepted) return `${head}: ${hit.count} violation${hit.count === 1 ? '' : 's'}`;
  const shown = hit.ids.slice(0, TOP_AC_IDS).join(', ');
  const more = hit.ids.length > TOP_AC_IDS ? `, +${hit.ids.length - TOP_AC_IDS} more` : '';
  return `${head}: ${hit.count} AC (${shown}${more})`;
}

// Keep the top-five ranking for fixes. Summarize limits from all findings,
// without copying free text, identifiers or artifact paths from the evidence.
function auditContext(audit, hits) {
  if (audit.accepted !== true || !Array.isArray(audit.criteria)) return [];
  const criteria = audit.criteria;
  const passed = criteria.filter((c) => c.status === 'PASS').length;
  const verified = criteria.filter((c) => c.verified === true).length;
  const population = audit.populationDetermined === true ? 'confirmed' : 'unknown';
  const lines = [
    `Reported ACs: ${criteria.length}, PASS: ${passed}, verified: ${verified}, AC population: ${population}`,
  ];
  if (passed > 0) {
    lines.push(
      'PASS: the tests mapped to the AC passed. It does not show that they cover the AC or that its expected value is right.'
    );
  }
  const codes = new Set(hits.map((hit) => hit.code));
  const host = [...HOST_ONLY_CODES, 'QA_TARGET_EXPECTED_SOURCE_UNTRUSTED'].filter((code) =>
    codes.has(code)
  );
  if (host.length)
    lines.push(`Host limits: ${host.join(', ')}. Evidence edits alone cannot clear these.`);
  if (
    codes.has('QA_TARGET_EXPECTED_DERIVED') ||
    codes.has('QA_TARGET_EXPECTED_REPRODUCED') ||
    codes.has('QA_TARGET_EXPECTED_SOURCE_UNRESOLVED')
  ) {
    lines.push(
      'Expected value: a sourced label alone cannot establish host trust in the reference.'
    );
  }
  if (
    codes.has('QA_ARTIFACT_UNRESOLVED') ||
    codes.has('QA_TARGET_EXPECTED_SOURCE_UNRESOLVED') ||
    codes.has('QA_CONTROL_LOG_UNRESOLVED')
  ) {
    lines.push('Artifact access: check the root and file. Safe resolution requires macOS 11+.');
  }
  const records = CONTRACT_ORDER.filter((code) => codes.has(code) && isRecord(code));
  if (records.length) lines.push(`Record only (no effect on verification): ${records.join(', ')}`);
  return lines;
}

/**
 * The summary lines for an audit result, with counts even when an accepted audit has no findings. The
 * production audit (`auditQaEvidence`) passes no AC population and keeps independence `unknown`,
 * so an accepted audit there always holds QA_AC_POPULATION_UNKNOWN and QA_INDEPENDENCE_UNKNOWN,
 * which only the host can clear, and the summary is never empty.
 *
 * @param {object} audit - the result of `auditQaEvidence`, as written to `--qa-audit-output`
 * @returns {string[]}
 */
export function formatQaAuditSummary(audit) {
  const hits = [...collectHits(audit ?? {}).values()].sort(
    (a, b) => tier(a.code) - tier(b.code) || b.count - a.count || rank(a.code) - rank(b.code)
  );
  const context = auditContext(audit ?? {}, hits);
  if (hits.length === 0) return context;
  const top = hits.slice(0, TOP_CODES);
  const accepted = audit.accepted === true;
  return [
    `QA evidence audit findings (top ${top.length} of ${hits.length} reason codes):`,
    ...top.map((hit) => hitLine(hit, accepted)),
    'QA evidence audit next steps:',
    ...top.map((hit) => `  ${hit.code}: ${qaAuditNextStep(hit.code)}`),
    ...context,
  ];
}
