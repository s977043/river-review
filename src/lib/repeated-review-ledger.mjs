/**
 * Repeated review ledger (#3013). Caller-side, opt-in, observe-only.
 *
 * Counts how many *valid* fixed-snapshot review passes a caller has, and
 * aggregates their findings with provenance, without judging correctness.
 * It returns judgment material only: it never yields a clean/GO verdict,
 * never changes a gate, and is not wired into any product path.
 *
 * Reuses the existing SSoT for coverage (`normalizeRunCoverageStatus`) and
 * finding candidate keys (`computeFingerprintV2`). A shared key is a grouping
 * candidate, not proof of semantic identity.
 */

import { computeFingerprintV2, normalizeSeverity, SEVERITY_RANK } from './finding-factory.mjs';
import { normalizeRunCoverageStatus } from './review-coverage.mjs';

export const REPEATED_VERIFICATION_DEFAULTS = Object.freeze({
  enabled: false,
  minimumSuccessfulReviewPasses: 5,
  maximumReviewAttempts: 8,
  maximumRevisionIterations: 5,
  replanAfter: 3,
  executionMode: 'observe-only',
});

const POSITIVE_INT_KEYS = [
  'minimumSuccessfulReviewPasses',
  'maximumReviewAttempts',
  'maximumRevisionIterations',
  'replanAfter',
];

/**
 * @param {object} [input]
 * @returns {{ok: boolean, config: object, errors: string[]}}
 */
export function validateRepeatedVerificationConfig(input = {}) {
  const config = { ...REPEATED_VERIFICATION_DEFAULTS, ...(input ?? {}) };
  const errors = [];
  if (typeof config.enabled !== 'boolean') errors.push('enabled must be a boolean');
  for (const key of POSITIVE_INT_KEYS) {
    if (!Number.isSafeInteger(config[key]) || config[key] < 1) {
      errors.push(`${key} must be a positive integer`);
    }
  }
  if (errors.length === 0 && config.maximumReviewAttempts < config.minimumSuccessfulReviewPasses) {
    errors.push('maximumReviewAttempts must be >= minimumSuccessfulReviewPasses');
  }
  if (config.executionMode !== 'observe-only') {
    errors.push('executionMode must be observe-only');
  }
  return { ok: errors.length === 0, config, errors };
}

const CONDITION_KEYS = ['instructionDigest', 'skillVersion', 'model', 'harness'];

const isNonEmptyString = (v) => typeof v === 'string' && v.trim().length > 0;

function conditionKey(condition) {
  if (!condition || !CONDITION_KEYS.every((k) => isNonEmptyString(condition[k]))) return null;
  return JSON.stringify(CONDITION_KEYS.map((k) => condition[k]));
}

// Counts only a run that proves it executed: an explicit LLM-executed fact and
// complete coverage with consistent, non-zero required-unit counts. This is
// stricter than `isIncompleteCoverageStatus`, which treats unknown as usable.
function executionEvidenceReason(record) {
  if (record?.llmNotExecuted !== false) {
    return record?.llmNotExecuted === true ? 'coverage-not_executed' : 'llm-execution-unknown';
  }
  const coverage = normalizeRunCoverageStatus(record);
  if (coverage !== 'complete') return `coverage-${coverage}`;
  const { requiredUnits, completedRequiredUnits } = record.reviewCoverage;
  if (
    !Number.isSafeInteger(requiredUnits) ||
    requiredUnits < 1 ||
    completedRequiredUnits !== requiredUnits
  ) {
    return 'coverage-counts-unverified';
  }
  return null;
}

function exclusionReason(pass, snapshot, seenExecutionIds) {
  if (!isNonEmptyString(pass?.executionId)) return 'missing-execution-id';
  if (seenExecutionIds.has(pass.executionId)) return 'duplicate-execution-id';
  if (pass.snapshotDigest !== snapshot.digest) return 'stale-snapshot';
  const key = conditionKey(pass.condition);
  if (key === null) return 'condition-unknown';
  if (key !== conditionKey(snapshot.condition)) return 'condition-mismatch';
  if (!Array.isArray(pass.findings) || pass.findings.some((f) => !f || typeof f !== 'object')) {
    return 'malformed-findings';
  }
  if (pass.cached === true) return 'cached-result';
  if (pass.cached !== false) return 'cache-status-unknown';
  if (pass.status !== 'completed') return pass.status === 'timed_out' ? 'timed-out' : 'failed';
  return executionEvidenceReason(pass.record);
}

/**
 * Evaluate the passes recorded for one fixed snapshot.
 *
 * @param {object} params
 * @param {object} [params.config]
 * @param {{digest: string, condition?: object}} params.snapshot
 * @param {object[]} [params.passes] - In execution order. Each:
 *   `{executionId, snapshotDigest, condition, status, cached?, record, findings}`.
 * @param {object} [params.stop] - Caller stop facts:
 *   `{humanEscalation?, safetyStop?, permissionDenied?, budgetExhausted?}`.
 */
export function evaluateRepeatedReview({ config, snapshot, passes = [], stop = {} } = {}) {
  const validated = validateRepeatedVerificationConfig(config);
  if (!validated.ok) {
    return { status: 'invalid-config', errors: validated.errors, validPassCount: 0 };
  }
  const cfg = validated.config;
  if (!cfg.enabled) return { status: 'disabled', validPassCount: 0 };
  const inputErrors = [];
  if (!isNonEmptyString(snapshot?.digest)) inputErrors.push('snapshot.digest is required');
  if (conditionKey(snapshot?.condition) === null) {
    inputErrors.push(
      'snapshot.condition must name instructionDigest, skillVersion, model, harness'
    );
  }
  if (!Array.isArray(passes)) inputErrors.push('passes must be an array');
  if (stop !== undefined && (stop === null || typeof stop !== 'object')) {
    inputErrors.push('stop must be an object');
  }
  if (inputErrors.length > 0) {
    return { status: 'invalid-input', errors: inputErrors, validPassCount: 0 };
  }

  const seen = new Set();
  const counted = [];
  const excluded = [];
  for (const [index, pass] of passes.entries()) {
    const reason = exclusionReason(pass, snapshot, seen);
    if (typeof pass?.executionId === 'string' && pass.executionId) seen.add(pass.executionId);
    if (reason)
      excluded.push({ attempt: index + 1, executionId: pass?.executionId ?? null, reason });
    else counted.push({ attempt: index + 1, pass });
  }

  const findings = new Map();
  counted.forEach(({ attempt, pass }, i) => {
    const validPassNumber = i + 1;
    const keysThisPass = new Set();
    for (const finding of pass.findings) {
      const key = computeFingerprintV2(finding);
      const severity = normalizeSeverity(finding.severity);
      const entry = findings.get(key) ?? {
        candidateKey: key,
        finding,
        severity,
        firstSeenValidPass: validPassNumber,
        firstSeenAttempt: attempt,
        observedInValidPasses: [],
        sources: [],
        occurrences: [],
        status: 'open',
      };
      // A shared key is only a grouping candidate: keep every occurrence's own
      // finding so a later, more severe or differently labelled one survives.
      entry.occurrences.push({
        validPass: validPassNumber,
        attempt,
        executionId: pass.executionId,
        finding,
      });
      if (SEVERITY_RANK[severity] > SEVERITY_RANK[entry.severity]) entry.severity = severity;
      if (!keysThisPass.has(key)) {
        keysThisPass.add(key);
        entry.observedInValidPasses.push(validPassNumber);
        entry.sources.push(pass.executionId);
      }
      findings.set(key, entry);
    }
  });
  const aggregated = [...findings.values()].map((f) => ({
    ...f,
    detectionPattern:
      f.observedInValidPasses.length === counted.length ? 'every-pass' : 'intermittent',
  }));
  const severeOpen = aggregated.filter((f) => SEVERITY_RANK[f.severity] >= SEVERITY_RANK.major);

  const validPassCount = counted.length;
  const attempts = passes.length;
  const shortfall = Math.max(0, cfg.minimumSuccessfulReviewPasses - validPassCount);
  stop = stop ?? {};
  let status;
  if (stop.humanEscalation) status = 'stopped-escalated';
  else if (stop.safetyStop || stop.permissionDenied) status = 'stopped-policy';
  else if (stop.budgetExhausted) status = 'stopped-limit';
  else if (shortfall === 0) status = 'minimum-reached';
  else if (attempts >= cfg.maximumReviewAttempts) status = 'stopped-limit';
  else status = 'continue';

  return {
    status,
    executionMode: cfg.executionMode,
    snapshotDigest: snapshot.digest,
    validPassCount,
    attempts,
    shortfall,
    replanSuggested: status === 'continue' && attempts >= cfg.replanAfter,
    excluded,
    findings: aggregated,
    severeOpen,
    noFindingsObserved: validPassCount > 0 && aggregated.length === 0,
    qualityAssured: false,
  };
}

/**
 * Compare two snapshot ledgers of an iterative review (revision N → N+1).
 * Findings absent from the later snapshot are `notObserved`, never resolved:
 * resolution needs explicit verification (#2322).
 *
 * @param {object} previous - evaluateRepeatedReview result for the earlier snapshot.
 * @param {object} next - evaluateRepeatedReview result for the revised snapshot.
 */
export function compareSnapshotLedgers(previous, next) {
  const errors = [];
  for (const [name, ledger] of [
    ['previous', previous],
    ['next', next],
  ]) {
    if (!Array.isArray(ledger?.findings) || !isNonEmptyString(ledger?.snapshotDigest)) {
      errors.push(`${name} is not an evaluated ledger (status: ${ledger?.status ?? 'missing'})`);
    }
  }
  if (errors.length === 0 && previous.snapshotDigest === next.snapshotDigest) {
    errors.push('both ledgers share one snapshot; intra-snapshot variance is not a revision');
  }
  if (errors.length > 0) return { status: 'not-comparable', errors };
  const prevKeys = new Set((previous?.findings ?? []).map((f) => f.candidateKey));
  const nextKeys = new Set((next?.findings ?? []).map((f) => f.candidateKey));
  return {
    status: 'compared',
    introduced: (next?.findings ?? []).filter((f) => !prevKeys.has(f.candidateKey)),
    notObserved: (previous?.findings ?? [])
      .filter((f) => !nextKeys.has(f.candidateKey))
      .map((f) => ({ ...f, status: 'not-observed-unverified' })),
    carriesPassesForward: false,
  };
}
