/**
 * Prefix evaluation for repeated review trials (#3013, conditions A/B/C).
 *
 * Scores one ledger (evaluateRepeatedReview result) against a human oracle at
 * pass prefixes 1/3/5. Labels are attached after the run by a labeler who did
 * not take part in the review: `finding.oracleId` for a match, or
 * `finding.oracleVerdict: 'false-positive'`. Anything else is `unjudged`, never
 * counted as valid or as a false positive.
 *
 * Cumulative recall over prefixes of one trial cannot decrease by construction,
 * so a rise is not evidence of an effect on its own. Report the per-prefix
 * increments, false positives and the spread across trials with it.
 */

function labelOf(finding, oracleIds) {
  if (typeof finding?.oracleId === 'string' && finding.oracleId) {
    return oracleIds.has(finding.oracleId) ? 'valid' : 'label-error';
  }
  if (finding?.oracleVerdict === 'false-positive') return 'false-positive';
  return 'unjudged';
}

/**
 * @param {object} params
 * @param {object} params.ledger - evaluateRepeatedReview result.
 * @param {{id: string, severity?: string}[]} params.oracle - Expected defects; empty for a clean case.
 * @param {number[]} [params.prefixes]
 */
export function evaluateOraclePrefixes({ ledger, oracle = [], prefixes = [1, 3, 5] }) {
  if (!Array.isArray(ledger?.findings) || !Number.isSafeInteger(ledger?.validPassCount)) {
    return { status: 'not-evaluable', reason: `ledger status ${ledger?.status ?? 'missing'}` };
  }
  const oracleIds = new Set(oracle.map((o) => o.id));
  const severeIds = new Set(
    oracle.filter((o) => o.severity === 'critical' || o.severity === 'major').map((o) => o.id)
  );
  let previousDetected = new Set();
  const rows = prefixes.map((prefix) => {
    if (prefix > ledger.validPassCount) {
      return { prefix, status: 'insufficient-passes', validPassCount: ledger.validPassCount };
    }
    // Judge each occurrence by its own label, so a later occurrence sharing a
    // candidate key is neither lost nor dated back to the first one.
    const occurrences = ledger.findings.flatMap((f) =>
      (f.occurrences ?? []).filter((o) => o.validPass <= prefix).map((o) => ({ f, o }))
    );
    const distinct = (label) =>
      new Set(
        occurrences
          .filter(({ o }) => labelOf(o.finding, oracleIds) === label)
          .map(({ f }) => f.candidateKey)
      ).size;
    const detected = new Set(
      occurrences
        .filter(({ o }) => labelOf(o.finding, oracleIds) === 'valid')
        .map(({ o }) => o.finding.oracleId)
    );
    const row = {
      prefix,
      status: 'evaluated',
      detectedOracleIds: [...detected].sort(),
      newValidSincePreviousPrefix: [...detected].filter((id) => !previousDetected.has(id)).length,
      recall: oracleIds.size === 0 ? null : detected.size / oracleIds.size,
      severeMisses: [...severeIds].filter((id) => !detected.has(id)).sort(),
      falsePositives: distinct('false-positive'),
      unjudged: distinct('unjudged'),
      labelErrors: distinct('label-error'),
    };
    previousDetected = detected;
    return row;
  });
  return { status: 'evaluated', monotonicByConstruction: true, rows };
}

/**
 * Spread of one metric across trials at each prefix. Trials whose row is not
 * evaluated are reported as missing, not dropped silently.
 *
 * @param {ReturnType<typeof evaluateOraclePrefixes>[]} trials
 * @param {'recall'|'falsePositives'|'newValidSincePreviousPrefix'} metric
 */
export function summarizeTrials(trials, metric) {
  const byPrefix = new Map();
  let notEvaluable = 0;
  for (const trial of trials) {
    if (trial?.status !== 'evaluated') {
      notEvaluable += 1;
      continue;
    }
    for (const row of trial.rows) {
      const bucket = byPrefix.get(row.prefix) ?? { values: [], missing: 0 };
      if (row.status === 'evaluated' && typeof row[metric] === 'number')
        bucket.values.push(row[metric]);
      else bucket.missing += 1;
      byPrefix.set(row.prefix, bucket);
    }
  }
  const prefixes = [...byPrefix.entries()]
    .sort(([a], [b]) => a - b)
    .map(([prefix, { values, missing }]) => ({
      prefix,
      n: values.length,
      missing,
      min: values.length ? Math.min(...values) : null,
      max: values.length ? Math.max(...values) : null,
      mean: values.length ? values.reduce((s, v) => s + v, 0) / values.length : null,
    }));
  return { metric, notEvaluable, prefixes };
}
