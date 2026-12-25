// Read-only projection. The caller owns the audit and provenance of the input.
const present = (value) => typeof value === 'string' && value.trim().length > 0;
const sameRun = (a, b) =>
  ['runId', 'base', 'head'].every((key) => present(a[key]) && a[key] === b[key]);

function indexBy(items, key) {
  const index = new Map();
  for (const item of items ?? []) {
    const value = item[key];
    if (!index.has(value)) index.set(value, []);
    index.get(value).push(item);
  }
  return index;
}

function resolveEvidence(path, bindings, evidence, manifest) {
  const refs = bindings.get(path) ?? [];
  const records = [];
  let incomplete = false;
  for (const { ref } of refs) {
    const candidates = evidence.get(ref) ?? [];
    const [record] = candidates;
    if (
      !present(ref) ||
      candidates.length !== 1 ||
      record.path !== path ||
      !sameRun(record, manifest) ||
      !['integration', 'unit', 'e2e', 'startup', 'manual'].includes(record.method) ||
      !['observed', 'blocked', 'unexecuted'].includes(record.execution)
    ) {
      incomplete = true;
      continue;
    }
    records.push({ ref, method: record.method, execution: record.execution });
  }
  const states = new Set(records.map((r) => r.execution));
  return {
    evidence: records,
    execution: !incomplete && states.size === 1 ? records[0].execution : 'unknown',
    incomplete,
  };
}

export function projectHandoff(manifest, input) {
  if (!sameRun(manifest, input)) throw new Error('Review identity mismatch');
  const { changes, base, head, runId } = manifest;
  const paths = new Set(changes.map((c) => c.path));
  if (
    paths.size !== changes.length ||
    [...paths].some((p) => typeof p !== 'string' || !p.length || p.includes('\0'))
  )
    throw new Error('Invalid change list');
  const coverage = input.reviewCoverage;
  const scope = coverage?.fileScope;
  const selected = new Set(scope?.selected);
  const excluded = indexBy(scope?.excluded, 'path');
  const units = indexBy(
    (coverage?.units ?? []).flatMap(({ id, status, subjects }) =>
      (subjects ?? []).map((path) => ({ path, id, status }))
    ),
    'path'
  );
  const bindings = indexBy(input.bindings, 'path');
  const evidence = indexBy(input.evidence, 'ref');
  const questions = indexBy(
    (input.questions ?? []).map(({ path, owner, reason, impact, step, options }) => ({
      path,
      owner,
      reason,
      impact,
      step,
      options,
    })),
    'path'
  );
  const findings = indexBy(
    [...(input.findings ?? []), ...(input.issues ?? [])].map((f, i) => ({
      path: f.file ?? f.location?.file ?? f.path,
      id: f.id ?? '#' + (i + 1),
      severity: f.severity ?? 'unknown',
    })),
    'path'
  );
  const rows = changes.map(({ path, status, previousPath }) => {
    const reasons = excluded.get(path) ?? [];
    const conflict = (selected.has(path) && reasons.length > 0) || reasons.length > 1;
    const selection = conflict
      ? 'conflict'
      : selected.has(path)
        ? 'selected'
        : ['configured_exclusion', 'diff_optimization'].includes(reasons[0]?.reasonCode)
          ? reasons[0].reasonCode
          : 'unknown';
    return {
      path,
      status,
      previousPath,
      selection,
      units: units.get(path) ?? [],
      findings: findings.get(path) ?? [],
      questions: questions.get(path) ?? [],
      ...resolveEvidence(path, bindings, evidence, manifest),
    };
  });
  const unmatched = (index) =>
    [...index].filter(([path]) => !paths.has(path)).flatMap(([, items]) => items);
  return {
    runId,
    base,
    head,
    complete: manifest.complete === true,
    scopeAvailable: !!scope,
    scopeComplete:
      Array.isArray(scope?.selected) &&
      Array.isArray(scope?.excluded) &&
      selected.size === scope.selected.length &&
      selected.size + scope.excluded.length === paths.size &&
      rows.every(
        (row) =>
          ['selected', 'configured_exclusion', 'diff_optimization'].includes(row.selection) &&
          (row.selection === 'selected' || !row.units.length)
      ) &&
      !unmatched(units).length,
    unmatchedBindings: unmatched(bindings).map(({ path, ref }) => ({ path, ref })),
    rows,
    unmatchedQuestions: unmatched(questions),
    unmatchedFindings: unmatched(findings),
  };
}
