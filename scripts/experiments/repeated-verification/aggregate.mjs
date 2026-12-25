// Scores the recorded passes against the oracle at prefixes 1/3/5.
// Usage: node aggregate.mjs <outDir> <labelsFile>
// labelsFile maps "<executionId>#<findingIndex>" to {"oracleId": "..."} or
// {"oracleVerdict": "false-positive"}; an unlabeled finding stays unjudged.
// A pass that was never launched is absent, so its prefix is insufficient-passes.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { evaluateRepeatedReview } from '../../../src/lib/repeated-review-ledger.mjs';
import { evaluateOraclePrefixes, summarizeTrials } from '../../../src/lib/repeated-review-eval.mjs';

const [outDir, labelsFile] = process.argv.slice(2);
const here = path.dirname(fileURLToPath(import.meta.url));
const { cases } = JSON.parse(readFileSync(path.join(here, 'cases.json'), 'utf8'));
const labels = JSON.parse(readFileSync(labelsFile, 'utf8'));
const record = {
  llmNotExecuted: false,
  reviewCoverage: { status: 'complete', requiredUnits: 1, completedRequiredUnits: 1 },
};

const report = { cases: [] };
const byLabel = { bug: [], clean: [] };
for (const c of cases) {
  const caseOut = { caseId: c.caseId, label: c.label, trials: [] };
  for (const t of [1, 2, 3]) {
    const passes = [];
    let condition = null;
    for (const p of [1, 2, 3, 4, 5]) {
      const id = `${c.caseId}-t${t}-p${p}`;
      const file = path.join(outDir, `${id}.json`);
      if (!existsSync(file)) continue;
      const r = JSON.parse(readFileSync(file, 'utf8'));
      condition ??= {
        instructionDigest: r.instructionDigest,
        skillVersion: 'repeated-verification-bundle-v2',
        model: (r.model ?? ['unknown']).join('+'),
        harness: 'claude-p-safe-mode-no-tools',
      };
      passes.push({
        executionId: id,
        snapshotDigest: c.commit,
        condition,
        findings: (r.findings ?? []).map((f, i) => ({ ...f, ...(labels[`${id}#${i}`] ?? {}) })),
        cached: false,
        status: r.status,
        record,
      });
    }
    if (!condition) {
      caseOut.trials.push({ trial: t, attempted: 0 });
      continue;
    }
    const ledger = evaluateRepeatedReview({
      config: { enabled: true },
      snapshot: { digest: c.commit, condition },
      passes,
      stop: {},
    });
    const scored = evaluateOraclePrefixes({ ledger, oracle: c.oracle });
    byLabel[c.label].push(scored);
    caseOut.trials.push({
      trial: t,
      attempted: passes.length,
      ledgerStatus: ledger.status,
      validPassCount: ledger.validPassCount,
      excluded: ledger.excluded,
      candidateKeys: ledger.findings?.length ?? null,
      rows: scored.rows,
    });
  }
  report.cases.push(caseOut);
}
report.summary = {
  bugRecall: summarizeTrials(byLabel.bug, 'recall'),
  bugFalsePositives: summarizeTrials(byLabel.bug, 'falsePositives'),
  bugUnjudged: summarizeTrials(byLabel.bug, 'unjudged'),
  cleanFalsePositives: summarizeTrials(byLabel.clean, 'falsePositives'),
  cleanUnjudged: summarizeTrials(byLabel.clean, 'unjudged'),
};
// Blind verdicts over distinct findings, when judge.mjs has run.
const judgeDir = path.join(outDir, 'judgments');
if (existsSync(judgeDir)) {
  report.verdicts = cases.map((c) => {
    const file = path.join(judgeDir, `${c.caseId}.json`);
    if (!existsSync(file)) return { caseId: c.caseId, judged: false };
    const { items } = JSON.parse(readFileSync(file, 'utf8'));
    const count = (v) => items.filter((i) => (i.verdict?.verdict ?? null) === v).length;
    return {
      caseId: c.caseId,
      label: c.label,
      distinctFindings: items.length,
      occurrences: items.reduce((s, i) => s + i.occurrences.length, 0),
      valid: count('valid'),
      invalid: count('invalid'),
      uncertain: count('uncertain'),
      noVerdict: count(null),
      matchedOracle: items.filter((i) => i.oracleId).length,
    };
  });
}
console.log(JSON.stringify(report, null, 2));
