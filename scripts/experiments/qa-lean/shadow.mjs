// Operator-only comparison. No gate or approval writes.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { auditQaEvidence } from '../../../src/lib/qa-evidence.mjs';
import {
  buildQaCompletionAssessment,
  serializeQaArtifact,
  classifyQaAudit,
  QA_COMPLETION_OUTCOMES,
} from '../../../src/lib/qa-completion.mjs';

const lean = (...args) => execFileSync('lean', args, { encoding: 'utf8', timeout: 30000 });
assert.match(lean('--version'), /version 4\.19\.0,/);
const output = lean(
  '-DwarningAsError=true',
  '--run',
  fileURLToPath(new URL('Audit.lean', import.meta.url))
);
const rows = new Map();
for (const line of output.trim().split(/\r?\n/)) {
  const [key, ...pair] = line.split(' ');
  assert(!rows.has(key), key);
  rows.set(key, pair);
}

const failure = 'QA_VERIFICATION_NOT_PASS';
const missing = 'QA_VERIFICATION_ASSERTIONS_MISSING';
function known(word) {
  const criteria = Array.from(word, (c, i) => ({
    acId: String(i),
    verified: c === 'v',
    status: c === 'v' ? 'PASS' : 'FAIL',
    reasonCodes: c === 'v' ? [] : c === 'f' ? [failure] : [failure, 'OTHER'],
  }));
  const verified = criteria.filter((x) => x.verified).length;
  return {
    accepted: true,
    criteria,
    projection: { total: word.length, verified, unverified: word.length - verified },
  };
}
const cases = new Map([
  ['absent', null],
  ['rejected', { accepted: false, projection: null }],
  ['undetermined', { accepted: true, projection: null }],
]);
function expand(word) {
  cases.set('k' + word, known(word));
  if (word.length < 4) for (const c of 'vfu') expand(word + c);
}
expand('');
assert.equal(cases.size, 124);
assert.deepEqual(new Set(rows.keys()), new Set(cases.keys()));
const seen = new Set();
function compare(key, audit, label = key) {
  const { outcome } = classifyQaAudit(audit);
  assert.deepEqual(
    [outcome, QA_COMPLETION_OUTCOMES[outcome]],
    rows.get(key),
    'RR_MISMATCH:' + label
  );
  seen.add(outcome);
}
for (const [key, audit] of cases) compare(key, audit);
assert.equal(seen.size, 7);
assert.deepEqual(seen, new Set(Object.keys(QA_COMPLETION_OUTCOMES)));

// Characterization only. Empty reasons satisfy Array.every; upstream not emitted by normal audit.
for (const [key, status, reasonCodes] of [
  ['kf', 'FAIL', []],
  ['kf', 'FAIL', [missing]],
  ['kf', 'FAIL', [failure, missing]],
  ['ku', 'FAIL', ['OTHER', failure]],
  ['ku', 'PASS', [failure]],
]) {
  const audit = known('f');
  Object.assign(audit.criteria[0], { status, reasonCodes });
  compare(key, audit, JSON.stringify({ key, status, reasonCodes }));
}
const badCount = known('v');
badCount.projection.total++;
assert.throws(() => classifyQaAudit(badCount), /not consistent/);
const badLength = known('f');
badLength.criteria = [];
assert.throws(() => classifyQaAudit(badLength), /disagree/);
const priorities = new Map();
for (const line of lean(
  '-DwarningAsError=true',
  '--run',
  fileURLToPath(new URL('Priority.lean', import.meta.url))
)
  .trim()
  .split(/\r?\n/)) {
  assert.match(line, /^[01]{4} [A-Z_]+$/);
  const [key, value] = line.split(' ');
  assert(!priorities.has(key));
  priorities.set(key, value);
}
assert.equal(priorities.size, 16);
const exercised = new Set();
let checks = 0;
for (const scope of ['task', 'final'])
  for (const human of [false, true])
    for (const blocked of [false, true])
      for (const tests of ['present', 'missing', 'unreadable'])
        for (const key of ['kv', 'kf']) {
          const audit = cases.get(key);
          const judge = {
            requirements: { total: 1, satisfied: 1, violated: 0, unverified: 0 },
            evidence: [
              { kind: 'diff', state: 'present' },
              { kind: 'tests', state: tests },
            ],
            validation: {
              state: human ? 'REQUIRES_HUMAN_JUDGMENT' : 'GOAL_MET',
              rationale: 'synthetic',
            },
          };
          if (scope === 'task') {
            judge.tasks = { total: 1, complete: 1, unsupportedClaims: 0 };
            judge.evidence.push({ kind: 'tasks', state: 'present' });
          }
          if (human) judge.humanJudgment = { boundary: 'business-value', question: 'synthetic?' };
          if (blocked) judge.blockedBy = ['synthetic blocker'];
          const qaArtifact = { path: 'qa/audit.json', sha256: serializeQaArtifact(audit).sha256 };
          const { assessment } = buildQaCompletionAssessment({ scope, audit, qaArtifact, judge });
          const bits = [human, blocked, tests !== 'present', key === 'kf'].map(Number).join('');
          assert.equal(
            assessment.state,
            priorities.get(bits),
            'RR_MISMATCH:' + [scope, tests, bits].join('/')
          );
          exercised.add(bits);
          checks++;
        }
assert.equal(exercised.size, 16);
assert.equal(checks, 48);
// Reproduce tests/qa-completion.test.mjs oneFailed through the public auditor.
const fixtures = new URL('../../../tests/fixtures/qa-evidence/', import.meta.url);
const { context, evidence } = JSON.parse(readFileSync(new URL('base.json', fixtures), 'utf8'));
const roots = Object.fromEntries(
  Object.entries(context.roots).map(([id, path]) => [id, fileURLToPath(new URL(path, fixtures))])
);
const result = evidence.verification[0];
result.status = 'FAIL';
result.attempts = [
  {
    ...result.attempts[0],
    status: 'FAIL',
    logRef: 'log-fail',
    assertions: { total: 3, passed: 2 },
    exitCode: 1,
  },
];
const upstream = await auditQaEvidence({ ...context, evidence: JSON.stringify(evidence), roots });
assert.equal(upstream.accepted, true);
assert.equal(upstream.criteria[0].status, 'FAIL');
assert(upstream.criteria[0].reasonCodes.includes(failure));
assert.equal(classifyQaAudit(upstream).outcome, 'population-undetermined');
console.log(
  JSON.stringify({
    mode: 'shadow',
    matched: cases.size,
    priorityChecks: checks,
    upstreamChecks: 1,
    outcomes: seen.size,
    boundaries: 5,
    projectionErrors: 2,
  })
);
