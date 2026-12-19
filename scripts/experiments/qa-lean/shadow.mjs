// Operator-only comparison. No gate, judge, stored audit or network access.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { classifyQaAudit, QA_COMPLETION_OUTCOMES } from '../../../src/lib/qa-completion.mjs';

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
function compare(key, audit) {
  const { outcome } = classifyQaAudit(audit);
  assert.deepEqual([outcome, QA_COMPLETION_OUTCOMES[outcome]], rows.get(key), key);
  seen.add(outcome);
}
for (const [key, audit] of cases) compare(key, audit);
assert.equal(seen.size, 7);
assert.deepEqual(seen, new Set(Object.keys(QA_COMPLETION_OUTCOMES)));

// Characterization only. Empty reasons satisfy Array.every; upstream reachability unknown.
for (const [key, status, reasonCodes] of [
  ['kf', 'FAIL', []],
  ['kf', 'FAIL', [missing]],
  ['kf', 'FAIL', [failure, missing]],
  ['ku', 'FAIL', ['OTHER', failure]],
  ['ku', 'PASS', [failure]],
]) {
  const audit = known('f');
  Object.assign(audit.criteria[0], { status, reasonCodes });
  compare(key, audit);
}
const badCount = known('v');
badCount.projection.total++;
assert.throws(() => classifyQaAudit(badCount), /not consistent/);
const badLength = known('f');
badLength.criteria = [];
assert.throws(() => classifyQaAudit(badLength), /disagree/);
console.log(
  JSON.stringify({
    mode: 'shadow',
    matched: cases.size,
    outcomes: seen.size,
    boundaries: 5,
    projectionErrors: 2,
  })
);
