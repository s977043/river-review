#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import { buildPairedReplay } from '../src/lib/paired-replay.mjs';

const usage =
  'Usage: node scripts/score-incident-review.mjs <replay-spec.json> [judgments.json [--summary]]';
const confirmedOutcomes = {
  positive: ['detected', 'missed'],
  negative: ['harmful', 'clear'],
};
const emptyJudgment = {
  kind: 'pending',
  evidenceRef: null,
  baseline: null,
  candidate: null,
};

function indexJudgments(document, experimentKey, caseKeys) {
  if (document?.experimentKey !== experimentKey || !Array.isArray(document?.cases)) {
    throw new Error('Judgments must contain cases and match the replay experimentKey.');
  }

  const judgments = new Map();
  const validKeys = new Set(caseKeys);
  for (const row of document.cases) {
    const key = row?.caseKey;
    if (!validKeys.has(key) || judgments.has(key)) {
      throw new Error(`Unexpected or duplicate judgment caseKey: ${String(key)}`);
    }

    const outcomes = [row.baseline, row.candidate];
    const evidenceRecorded = typeof row.evidenceRef === 'string' && row.evidenceRef.trim() !== '';
    const valid =
      row.kind === 'pending'
        ? outcomes.every((value) => value === null)
        : Object.hasOwn(confirmedOutcomes, row.kind) &&
          evidenceRecorded &&
          outcomes.every((value) => value === null || confirmedOutcomes[row.kind].includes(value));
    if (!valid) throw new Error(`Invalid judgment for caseKey: ${key}`);
    judgments.set(key, row);
  }
  return judgments;
}

function summarize(cases, kind, measuredOutcome) {
  const eligible = cases.filter((row) => row.kind === kind);
  const compared = eligible.filter((row) => row.status === 'compared');
  const denominator = compared.length;
  const arm = (side) => {
    const numerator = compared.filter((row) => row[side] === measuredOutcome).length;
    return { numerator, denominator, rate: denominator ? numerator / denominator : null };
  };

  return {
    eligible: eligible.length,
    notCompared: eligible.length - denominator,
    baseline: arm('baseline'),
    candidate: arm('candidate'),
  };
}

async function readJson(path) {
  const contents = await readFile(path, 'utf8');
  try {
    return JSON.parse(contents);
  } catch {
    throw new Error(`Invalid JSON in ${path}`);
  }
}

async function main([specPath, judgmentsPath, ...extra]) {
  if (specPath === '--help' && !judgmentsPath) {
    process.stdout.write(`${usage}\n`);
    return;
  }
  const summary = extra.length === 1 && extra[0] === '--summary';
  if (!specPath || judgmentsPath === '--summary' || (extra.length && !summary)) {
    throw new Error(usage);
  }

  const spec = await readJson(specPath);
  const replay = buildPairedReplay(spec);
  const { dataset, experimentKey } = replay.manifest;
  const { caseKeys, heldOutCaseKeys } = dataset;
  if (!judgmentsPath) {
    const cases = caseKeys.map((caseKey) => ({ caseKey, ...emptyJudgment }));
    process.stdout.write(`${JSON.stringify({ experimentKey, cases }, null, 2)}\n`);
    return;
  }

  const document = await readJson(judgmentsPath);
  const judgments = indexJudgments(document, experimentKey, caseKeys);
  const pairedKeys = new Set(replay.pairing.cases.map((row) => row.caseKey));
  const heldOutKeys = new Set(heldOutCaseKeys);
  const cases = caseKeys.map((caseKey) => {
    const { kind, baseline, candidate } = judgments.get(caseKey) ?? emptyJudgment;
    let status = 'compared';
    if (!pairedKeys.has(caseKey)) status = 'unpaired';
    else if (kind === 'pending') status = 'pending';
    else if (baseline === null || candidate === null) status = 'inconclusive';

    return { caseKey, heldOut: heldOutKeys.has(caseKey), kind, status, baseline, candidate };
  });

  const partitions = {};
  for (const [partition, heldOut] of [
    ['development', false],
    ['heldOut', true],
  ]) {
    const scoped = cases.filter((row) => row.heldOut === heldOut);
    const compared = scoped.filter((row) => row.status === 'compared');
    partitions[partition] = {
      caseCount: scoped.length,
      comparedCount: compared.length,
      pendingCount: scoped.filter((row) => row.status === 'pending').length,
      unpairedCount: scoped.filter((row) => row.status === 'unpaired').length,
      inconclusiveCount: scoped.filter((row) => row.status === 'inconclusive').length,
      knownDefectRecall: summarize(scoped, 'positive', 'detected'),
      harmfulFalsePositiveRate: summarize(scoped, 'negative', 'harmful'),
      detectionRegressions: compared
        .filter(
          (row) =>
            row.kind === 'positive' && row.baseline === 'detected' && row.candidate === 'missed'
        )
        .map((row) => row.caseKey),
      newHarmfulFalsePositives: compared
        .filter(
          (row) =>
            row.kind === 'negative' && row.baseline === 'clear' && row.candidate === 'harmful'
        )
        .map((row) => row.caseKey),
    };
  }

  if (summary) {
    const aggregates = {};
    for (const [name, part] of Object.entries(partitions)) {
      aggregates[name] = {
        caseCount: part.caseCount,
        comparedCount: part.comparedCount,
        pendingCount: part.pendingCount,
        unpairedCount: part.unpairedCount,
        inconclusiveCount: part.inconclusiveCount,
        knownDefectRecall: part.knownDefectRecall,
        harmfulFalsePositiveRate: part.harmfulFalsePositiveRate,
        detectionRegressionCount: part.detectionRegressions.length,
        newHarmfulFalsePositiveCount: part.newHarmfulFalsePositives.length,
      };
    }
    const feedback = {
      experimentKey,
      partitions: aggregates,
      unkeyedRunCount: replay.pairing.unkeyedRunCount,
      pairingWarningCount: replay.pairing.warnings.length,
      configurationDiffers: replay.activationCheck.configurationDiffers,
      requiresHumanJudgment: true,
    };
    process.stdout.write(`${JSON.stringify(feedback, null, 2)}\n`);
    return;
  }

  const report = {
    experimentKey,
    unkeyedRunCount: replay.pairing.unkeyedRunCount,
    pairingWarnings: replay.pairing.warnings,
    configurationDiffers: replay.activationCheck.configurationDiffers,
    sourceCommitShaCoverage: replay.activationCheck.sourceCommitShaCoverage,
    crossSideSourceCommitSha: replay.activationCheck.crossSideSourceCommitSha,
    partitions,
    cases,
    requiresHumanJudgment: true,
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

main(process.argv.slice(2)).catch((error) => {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
});
