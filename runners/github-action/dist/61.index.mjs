export const id = 61;
export const ids = [61];
export const modules = {

/***/ 7090:
/***/ ((__unused_webpack___webpack_module__, __webpack_exports__, __webpack_require__) => {


// EXPORTS
__webpack_require__.d(__webpack_exports__, {
  writeRunHandoff: () => (/* binding */ writeRunHandoff)
});

// EXTERNAL MODULE: external "node:crypto"
var external_node_crypto_ = __webpack_require__(7598);
// EXTERNAL MODULE: external "node:fs"
var external_node_fs_ = __webpack_require__(3024);
// EXTERNAL MODULE: external "node:path"
var external_node_path_ = __webpack_require__(6760);
// EXTERNAL MODULE: ./src/lib/git.mjs
var git = __webpack_require__(8613);
// EXTERNAL MODULE: external "node:child_process"
var external_node_child_process_ = __webpack_require__(1421);
;// CONCATENATED MODULE: ./src/lib/file-handoff-git.mjs


function changedFiles(base, head, cwd = process.cwd()) {
  for (const sha of [base, head]) {
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(sha)) throw Error('Expected full commit IDs');
    if (
      (0,external_node_child_process_.execFileSync)('git', ['rev-parse', '--verify', sha + '^{commit}'], {
        cwd,
        encoding: 'utf8',
      }).trim() !== sha
    )
      throw Error('Invalid commit');
  }
  const bytes = (0,external_node_child_process_.execFileSync)(
    'git',
    [
      'diff',
      '--no-relative',
      '--no-ext-diff',
      '--no-textconv',
      '--ignore-submodules=none',
      '--name-status',
      '-z',
      '-M',
      base,
      head,
      '--',
    ],
    { cwd, maxBuffer: 64 * 1024 * 1024 }
  );
  const tokens = new TextDecoder('utf-8', { fatal: true }).decode(bytes).split('\0');
  const changes = [];
  for (let i = 0; i < tokens.length - 1;) {
    const status = tokens[i++];
    const previousPath = status.startsWith('R') ? tokens[i++] : undefined;
    changes.push({ status, previousPath, path: tokens[i++] });
  }
  return changes;
}

;// CONCATENATED MODULE: ./src/lib/file-handoff.mjs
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

function projectHandoff(manifest, input) {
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

// EXTERNAL MODULE: ./src/cli/render.mjs
var render = __webpack_require__(1250);
;// CONCATENATED MODULE: ./src/cli/file-handoff.mjs


function safe(value) {
  return String(value ?? '未指定')
    .replace(/[\p{Cc}\p{Cf}]/gu, (c) =>
      JSON.stringify(c)
        .slice(1, -1)
        .replace(/[\p{Cc}\p{Cf}]/gu, '�')
    )
    .replace(/[^\p{L}\p{N} ./_-]/gu, (c) => '&#' + c.codePointAt(0) + ';');
}

function formatHandoff(report, input = {}) {
  const { rows, unmatchedFindings, unmatchedQuestions } = report;
  const findings = rows.flatMap((r) => r.findings).concat(unmatchedFindings);
  const questions = rows.flatMap((r) => r.questions).concat(unmatchedQuestions);
  const remaining = rows.filter((r) => r.execution !== 'observed');
  const surface = (0,render/* buildHumanDecisionSurface */.XH)({
    artifact: input,
    result: {
      ...input,
      plan: {
        ...input.plan,
        riskAssessment: input.plan?.riskAssessment ?? input.summary?.riskSummary,
      },
    },
  });
  if (surface.coverageStatus) surface.coverageStatus = safe(surface.coverageStatus);
  const lines = [
    (0,render/* formatHumanDecisionSurfaceMarkdown */.LL)(surface) ?? '',
    '### 変更別の確認記録（観測専用）',
    '変更 ' +
      rows.length +
      ' 件 / 動作未確認 ' +
      remaining.length +
      ' 件 / 質問 ' +
      questions.length +
      ' 件。詳細は同じ入力の JSON を参照。',
  ];
  if (!report.complete || !report.scopeComplete) lines.push('変更一覧または選択台帳が不完全です。');
  if (report.unmatchedBindings.length)
    lines.push('対象外の証跡参照 ' + report.unmatchedBindings.length + ' 件');
  lines.push('', '#### 指摘の再現（元のレビューを参照）');
  for (const f of findings) lines.push('- ' + [f.path, f.id, f.severity].map(safe).join(' / '));
  lines.push('', '#### 担当者への確認');
  const groups = new Map();
  for (const { path, owner, reason, impact, step, options } of questions) {
    const text = [owner, reason, impact, step, options].map(safe).join(' / ');
    if (!groups.has(text)) groups.set(text, new Set());
    groups.get(text).add(path);
  }
  for (const [text, paths] of groups)
    lines.push('- ' + text + ' → ' + [...paths].map(safe).join('、'));
  lines.push('', '#### 動作未確認（対象別の実行記録を確認）');
  for (const row of remaining)
    lines.push('- ' + [row.path, row.selection, row.execution].map(safe).join(' / '));
  return lines.join('\n');
}

// EXTERNAL MODULE: ./src/lib/run-gate.mjs
var run_gate = __webpack_require__(594);
;// CONCATENATED MODULE: ./src/cli/run-handoff.mjs









// Never bind an uncommitted working tree to a commit. Do not infer execution
// evidence from the review, even if a unit completed without findings.
async function writeRunHandoff(target, context, result) {
  const { repoRoot, mergeBase: base, commitSha: head, dirty, reviewFileScope: fileScope } = context;
  if (
    !(0,external_node_path_.isAbsolute)(target) ||
    !/[.](json|md)$/.test(target) ||
    dirty !== false ||
    (await (0,git/* getHeadSha */.JA)(repoRoot)) !== head ||
    (await (0,git/* isWorkingTreeDirty */.mM)(repoRoot)) !== false
  )
    throw Error('Unavailable handoff');
  const changes = changedFiles(base, head, repoRoot);
  const manifest = { base, head, runId: (0,external_node_crypto_.randomUUID)(), changes, complete: true };
  const input = {
    base,
    head,
    runId: manifest.runId,
    findings: result?.findings ?? [],
    reviewCoverage: { ...result?.reviewCoverage, fileScope },
  };
  const report = projectHandoff(manifest, input);
  report.reviewState = result
    ? 'result_available'
    : !report.scopeComplete || fileScope?.selected?.length
      ? 'unknown'
      : changes.length
        ? 'excluded'
        : 'empty';
  report.llmNotExecuted = !result || result.llmNotExecuted === true;
  let output;
  if (target.endsWith('.md')) {
    const existing = result ? { ...result, ...(0,run_gate/* deriveRunGate */.C)(result) } : {};
    output = 'Review state: ' + report.reviewState + '\n\n' + formatHandoff(report, existing);
  } else output = JSON.stringify(report);
  (0,external_node_fs_.writeFileSync)(target, output + '\n', { flag: 'wx', mode: 0o600 });
}


/***/ })

};

//# sourceMappingURL=61.index.mjs.map