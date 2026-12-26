// #2378: untrusted observation only. No gate, model, network, or raw replay payload.
import { createHash } from 'node:crypto';
import { lstatSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import Ajv from 'ajv/dist/2020.js';
import { deriveReviewCoverage } from '../src/lib/review-coverage.mjs';

const validate = new Ajv({ strict: false }).compile(
  JSON.parse(
    readFileSync(new URL('../schemas/review-coverage.schema.json', import.meta.url), 'utf8')
  )
);
const digest = (input) => createHash('sha256').update(input).digest('hex');
const sha = (value) =>
  typeof value === 'string' && value !== '0'.repeat(40) && /^[a-f0-9]{40}$/.test(value);
const positive = (value) => Number.isSafeInteger(value) && value > 0;

function envelope({ pr, head, base, merge, run, attempt }) {
  if (
    ![pr, run, attempt].every(positive) ||
    ![head, base, merge].every(sha) ||
    new Set([head, base, merge]).size !== 3
  )
    throw new Error('Invalid PR metadata');
  return { version: 1, pr, head, base, merge, run, attempt, cases: [], reason: null };
}

function consistent(c) {
  if (!validate(c) || new Set(c.units.map((u) => u.id)).size !== c.units.length) return false;
  const derived = deriveReviewCoverage(c.units);
  return Object.keys(derived).every((k) => isDeepStrictEqual(derived[k], c[k]));
}

export function observe(raw, context) {
  const row = { ...envelope(context), recordSha256: digest(raw) };
  const reject = (reason) => ({ ...row, reason });
  const r = JSON.parse(raw);
  if (
    !r ||
    r.phase !== 'midstream' ||
    typeof r.runId !== 'string' ||
    !r.runId.trim() ||
    r.commitSha !== row.merge ||
    r.mergeBase !== row.base ||
    r.provenance?.sourceCommitSha !== row.merge ||
    r.provenance.dirty !== false ||
    r.provenance.evidenceSource !== 'CI' ||
    r.provenance.generatedByCandidate === true
  )
    return reject('unbound-record');
  if (r.llmNotExecuted === true) return reject('llm-not-executed');
  if (r.llmNotExecuted !== undefined && r.llmNotExecuted !== false)
    return reject('unknown-execution');
  const c = r.reviewCoverage;
  if (!consistent(c)) return reject('unknown-coverage');
  if (c.fileScope?.selected.length === 0) return reject('empty-selection');
  if (
    !['human-review-required', 'human-review-recommended', 'auto-approve'].includes(r.decision) ||
    !Array.isArray(r.findings) ||
    r.finalSummary?.findingsCount !== r.findings.length ||
    !r.findings.every((f) => ['critical', 'major', 'minor', 'info'].includes(f?.severity))
  )
    return reject('unknown-outcome');
  const completed = c.units.filter((u) => u.status === 'completed');
  const roles = new Set(completed.map((u) => u.reviewerRole.trim()).filter(Boolean)).size;
  const failed = c.units.filter((u) => u.status === 'failed').length;
  const timedOut = c.units.filter((u) => u.status === 'timed_out').length;
  if (!completed.length && !failed && !timedOut) return reject('no-units');
  const blocking = r.findings.filter((f) => ['critical', 'major'].includes(f.severity)).length;
  const human =
    r.decision === 'human-review-required' ||
    r.gate?.decision === 'ESCALATE' ||
    r.gate?.inputs?.riskAction === 'require_human_review';
  const partial = c.status === 'partial';
  const error = failed + timedOut > 0;
  const complete =
    c.status === 'complete' &&
    !error &&
    c.requiredUnits > 0 &&
    r.gate?.decision !== 'NO_GO' &&
    r.gate?.inputs?.strictBlock !== true &&
    r.gate?.inputs?.reviewExecuted !== false &&
    r.finalSummary.suppressedCount === 0 &&
    r.finalSummary.overflowCount === 0 &&
    r.suppressedFindings?.length === 0 &&
    !r.overflowFindings?.length;
  const count = r.findings.length;
  const flags = {
    'no-finding': complete && count === 0 && !human && r.decision === 'auto-approve',
    blocking: blocking > 0,
    'advisory-only': complete && count > 0 && !blocking && !human,
    'human-review-required': human,
    partial,
    'timeout-or-failed': error,
    'multi-review': roles >= 2,
    mixed: [blocking > 0, human, partial || error].filter(Boolean).length >= 2,
  };
  const cases = Object.keys(flags).filter((k) => flags[k]);
  return {
    ...row,
    cases,
    reason: cases.length ? null : 'unclassified',
    coverage: c.status,
    completed: completed.length,
    roles,
    failed,
    timedOut,
    count,
    blocking,
    human,
  };
}

export function collect(dir, context) {
  const row = envelope(context);
  try {
    if (realpathSync(dir) !== resolve(dir)) return { ...row, reason: 'unsafe-path' };
    const files = readdirSync(dir).filter((n) => n.endsWith('.json'));
    if (files.length !== 1) return { ...row, reason: files.length ? 'ambiguous' : 'missing' };
    const path = resolve(dir, files[0]);
    const stat = lstatSync(path);
    if (!stat.isFile() || stat.nlink !== 1 || stat.size > 8 * 1024 * 1024)
      return { ...row, reason: 'unsafe-file' };
    const raw = readFileSync(path);
    const record = JSON.parse(raw);
    if (files[0] !== record?.runId + '.json') return { ...row, reason: 'wrong-name' };
    return observe(raw, context);
  } catch {
    return { ...row, reason: 'unreadable' };
  }
}

export function capture(dir, context, env) {
  const rawId = Number(env.RAW_ID);
  const rawDigest = env.RAW_DIGEST?.replace(/^sha256:/, '');
  if (
    env.CAPTURE_OK !== 'true' ||
    !positive(rawId) ||
    !rawDigest ||
    !/^[a-f0-9]{64}$/.test(rawDigest)
  ) {
    return { ...envelope(context), reason: 'unconfirmed-upload' };
  }
  return { ...collect(dir, context), rawId, rawDigest };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const e = process.env;
  const context = {
    pr: Number(e.PR_NUMBER),
    head: e.PR_HEAD,
    base: e.PR_BASE,
    merge: e.GITHUB_SHA,
    run: Number(e.GITHUB_RUN_ID),
    attempt: Number(e.GITHUB_RUN_ATTEMPT),
  };
  const row = capture('.river/runs', context, e);
  process.stdout.write(JSON.stringify(row) + '\n');
}
