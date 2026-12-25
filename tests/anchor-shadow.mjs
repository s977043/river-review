// Offline adapter for #3150. No production imports or review decisions.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(path, 'utf8'));
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const base = 'f6fa421f514fa90106799843ba3ad1f3abe6e493';
const ids = ['M9', 'W1'];
const roles = ['decision', 'observation'];
const patterns = [
  'a FAIL under unknown independence is unconfirmed',
  'the audit file equals a direct auditQaEvidence call on the observed HEAD',
  'M9: unknown independence keeps a mixed FAIL unconfirmed',
];
const specs = [
  '1d3a9651bf1ef974602df442554992a824c1289f66d86b4e2ee8c5f73ba5649c',
  '755fce0185901c162b5c72a43f8b3d21909b722fa1964120a6f42bb416ad7c8e',
];

// Reviewed calls within functions, not a file-wide purity rule.
function role(body) {
  if (body.includes('criterion.reasonCodes.every('))
    return body.includes('classifyQaAudit(') ? 'duplicate' : 'decision';
  if (body.includes('await listTrackedChanges(')) return 'observation';
  if (body.includes('classifyQaAudit(')) return 'delegate';
  return 'unknown';
}
function inspectBoundaries() {
  const source = git('show', base + ':src/lib/qa-completion.mjs');
  const cli = git('show', base + ':src/cli/commands/run.mjs');
  const body = (text, name) => text.split('function ' + name + '(')[1].split('\n}')[0];
  assert.equal(role(body(source, 'classifyQaAudit')), 'decision');
  assert.equal(role(body(source, 'buildQaCompletionAssessment')), 'delegate');
  assert.equal(role(body(cli, 'writeQaEvidenceAudit')), 'observation');
  assert.equal(role('classifyQaAudit(a); criterion.reasonCodes.every(ok)'), 'duplicate');
  assert.equal(role('readFileSync(schema)'), 'unknown');
}

const [anchorsPath, tablePath, before, after] = process.argv.slice(2);
inspectBoundaries();
if (anchorsPath === '--patterns') {
  console.log(JSON.stringify(patterns));
} else if (anchorsPath) {
  const anchors = read(anchorsPath);
  assert.equal(anchors.length, 2);
  for (const [index, row] of anchors.entries()) {
    const { specDigest, ...fields } = row;
    assert.equal(row.criterionRef, ids[index]);
    assert.equal(specDigest, specs[index]);
    assert.equal(
      hash(Object.fromEntries(Object.entries(fields).sort(([a], [b]) => (a < b ? -1 : 1)))),
      specDigest
    );
  }
  const table = read(tablePath);
  const original = JSON.parse(git('show', base + ':scripts/experiments/qa-audit-mutations.json'));
  original.testSelection.patterns = patterns;
  assert.deepEqual(table, original);
  const tableHash = createHash('sha256').update(readFileSync(tablePath)).digest('hex');
  const reports = [read(before), read(after)];
  assert.equal(reports[0].rev, base);
  assert.match(reports[1].rev, /^[a-f0-9]{40}$/);
  const extra = 'tests/anchor-boundary.test.mjs';
  assert.equal(git('diff', '--name-only', base, reports[1].rev), extra);
  assert.equal(git('show', reports[1].rev + ':' + extra), readFileSync(extra, 'utf8').trim());
  assert.deepEqual(reports[0].environment, reports[1].environment);
  const rows = [];
  for (const [index, r] of reports.entries()) {
    const group = index ? 'B' : 'A';
    assert.equal(r.kind, 'qa-audit-mutation-eval/v1');
    assert.equal(r.verdict, 'EVALUATED');
    assert.deepEqual(r.inconclusiveReasons, []);
    assert.equal(r.mutationTableSha256, tableHash);
    assert.equal(r.baseline.code, 0);
    assert.deepEqual(r.baseline.failed, []);
    assert.ok(r.baseline.passed > 0);
    assert.deepEqual(
      r.testFiles,
      [...anchors.map((a) => a.test), ...(index ? [extra] : [])].sort()
    );
    assert.deepEqual(
      r.mutations.map((m) => m.id),
      ids
    );
    for (const [n, m] of r.mutations.entries()) {
      assert.equal(m.file, anchors[n].path);
      const allowed = [
        'killed',
        'killed-unconfirmed',
        'tautology',
        'TIMEOUT',
        'ERROR',
        'INVALID',
        'survived-non-equivalent',
        'survived-equivalent-on-witness',
        'survived-unclassified',
      ];
      assert.ok(allowed.includes(m.result));
      const names =
        n === 0
          ? ['state table > ' + patterns[0] + ', not INCOMPLETE', ...(index ? [patterns[2]] : [])]
          : ['river run --qa-evidence > ' + patterns[1]];
      const expectedFailure =
        m.result === 'killed' &&
        Array.isArray(m.failedTests) &&
        m.failedTests.some((name) => names.includes(name));
      rows.push({
        version: 1,
        group,
        id: m.id,
        role: roles[n],
        spec: specs[n],
        source: base,
        table: tableHash,
        environment: hash(r.environment),
        repeat: 1,
        budget: 'factor3-min60',
        tests: hash(r.testFiles.map((p) => git('show', r.rev + ':' + p))),
        run: r.rev,
        attempt: 1,
        evidence: hash(r),
        baseline: true,
        raw: m.result,
        expectedFailure,
        confirmed: expectedFailure,
        ms: m.durationMs,
        cost: null,
      });
    }
  }
  console.log(JSON.stringify(rows));
}
