// QA evidence skeleton and JUnit conversion (src/lib/qa-evidence-junit.mjs) against
// docs/development/qa-evidence-contract.md. Outputs are checked with the existing validator
// (src/lib/qa-evidence.mjs), never with a re-derived copy of its rules.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';

import {
  auditQaEvidence,
  checkQaEvidence,
  determineAcPopulation,
  judgeQaEvidence,
} from '../src/lib/qa-evidence.mjs';
import {
  JUNIT_ARTIFACT_ID,
  JUNIT_LIMITS,
  buildQaEvidenceSkeleton,
  convertJunitToQaEvidence,
  parseJunitXml,
} from '../src/lib/qa-evidence-junit.mjs';
import { main } from '../scripts/qa-evidence-from-junit.mjs';

const FIXTURES = new URL('./fixtures/qa-evidence-junit/', import.meta.url);
const MIXED = readFileSync(new URL('mixed.xml', FIXTURES));
const NODE_TEST = readFileSync(new URL('node-test.xml', FIXTURES));
const REPOSITORY = 'owner/name';
const REVISION = 'a'.repeat(40);
const ARTIFACT = { root: 'repository', path: 'reports/junit.xml' };

function convert(junit, mapping, overrides = {}) {
  return convertJunitToQaEvidence({
    junit,
    mapping,
    repository: REPOSITORY,
    subjectRevision: REVISION,
    artifact: ARTIFACT,
    ...overrides,
  });
}

const byAc = (evidence) => new Map(evidence.verification.map((result) => [result.acId, result]));

function assertAccepted(evidence) {
  const checked = checkQaEvidence(JSON.stringify(evidence), {
    population: determineAcPopulation(null),
  });
  assert.equal(checked.accepted, true, JSON.stringify(checked.violations));
}

describe('parseJunitXml', () => {
  test('reads outcomes, suite paths and RFC 3339 suite timestamps', () => {
    const parsed = parseJunitXml(MIXED);
    assert.equal(parsed.ok, true);
    assert.deepEqual(
      parsed.testcases.map(({ fullName, outcome, startedAt }) => [fullName, outcome, startedAt]),
      [
        ['api > returns 200', 'pass', '2026-12-01T10:00:00Z'],
        ['api > returns 404 for <missing> ids', 'failure', '2026-12-01T10:00:00Z'],
        ['api > handles timeout', 'error', '2026-12-01T10:00:00Z'],
        ['api > auth > rejects expired token', 'skipped', '2026-12-01T10:05:00+09:00'],
        ['api > auth > accepts ✓ valid token', 'pass', '2026-12-01T10:05:00+09:00'],
        ['ui > renders header', 'pass', null],
      ]
    );
  });

  test('a timestamp without a time-zone offset is not used', () => {
    const parsed = parseJunitXml(
      '<testsuite name="s" timestamp="2026-12-01T10:00:00"><testcase name="t"/></testsuite>'
    );
    assert.equal(parsed.testcases[0].startedAt, null);
  });

  test('reads the junit reporter output of node:test', () => {
    const parsed = parseJunitXml(NODE_TEST);
    assert.equal(parsed.ok, true);
    assert.deepEqual(
      parsed.testcases.map(({ fullName, outcome }) => [fullName, outcome]),
      [
        ['login > accepts valid password', 'pass'],
        ['login > rejects <bad> & &quot;odd&quot; password', 'failure'],
        ['login > is skipped', 'skipped'],
        ['login > is todo', 'skipped'],
        ['top level throws', 'failure'],
      ]
    );
  });

  const malformed = {
    empty: '',
    'not xml': 'hello',
    'unclosed root': '<testsuites><testsuite name="a">',
    'mismatched end tag': '<testsuites><testsuite></testcase></testsuites>',
    'text outside the root': '<testsuites/>trailing',
    'two roots': '<testsuites/><testsuites/>',
    'unknown root': '<report><testcase name="a"/></report>',
    'unquoted attribute': '<testsuites><testcase name=a/></testsuites>',
    'duplicate attribute': '<testsuites><testcase name="a" name="b"/></testsuites>',
    'undeclared entity': '<testsuites><testcase name="&custom;"/></testsuites>',
    'unterminated entity': '<testsuites><testcase name="a &amp b"/></testsuites>',
    'NUL character reference': '<testsuites><testcase name="&#0;"/></testsuites>',
    'lt inside an attribute': '<testsuites><testcase name="a<b"/></testsuites>',
    'unterminated comment': '<testsuites><!-- x </testsuites>',
    'CDATA outside the root': '<![CDATA[x]]><testsuites/>',
  };
  for (const [name, xml] of Object.entries(malformed)) {
    test(`malformed: ${name} returns an error instead of throwing`, () => {
      const parsed = parseJunitXml(xml);
      assert.equal(parsed.ok, false);
      assert.equal(parsed.errors[0].code, 'JUNIT_MALFORMED');
    });
  }

  test('a non-string, non-Buffer input returns an error', () => {
    for (const input of [undefined, null, 42, {}]) {
      assert.equal(parseJunitXml(input).errors[0].code, 'JUNIT_INPUT_INVALID');
    }
  });

  const declarations = {
    DOCTYPE: '<!DOCTYPE testsuites SYSTEM "file:///etc/passwd"><testsuites/>',
    'internal entity subset':
      '<?xml version="1.0"?><!DOCTYPE t [<!ENTITY a "aaaa"><!ENTITY b "&a;&a;">]>' +
      '<testsuites><testcase name="&b;"/></testsuites>',
    'ENTITY inside the root': '<testsuites><!ENTITY x "y"></testsuites>',
  };
  for (const [name, xml] of Object.entries(declarations)) {
    test(`rejects ${name} without expanding it`, () => {
      const parsed = parseJunitXml(xml);
      assert.equal(parsed.ok, false);
      assert.equal(parsed.errors[0].code, 'JUNIT_DOCTYPE_REJECTED');
    });
  }

  test('input size: the limit is accepted and one byte more is rejected', () => {
    const root = '<testsuites/>';
    const atLimit = root + ' '.repeat(JUNIT_LIMITS.bytes - root.length);
    assert.equal(parseJunitXml(atLimit).ok, true);
    const over = parseJunitXml(`${atLimit} `);
    assert.equal(over.ok, false);
    assert.equal(over.errors[0].code, 'JUNIT_TOO_LARGE');
    assert.equal(parseJunitXml(Buffer.from(`${atLimit} `)).errors[0].code, 'JUNIT_TOO_LARGE');
  });

  test('nesting deeper than the limit is rejected', () => {
    const depth = JUNIT_LIMITS.depth;
    const nested = (n) =>
      `<testsuites>${'<testsuite>'.repeat(n - 1)}${'</testsuite>'.repeat(n - 1)}</testsuites>`;
    assert.equal(parseJunitXml(nested(depth)).ok, true);
    assert.equal(parseJunitXml(nested(depth + 1)).errors[0].code, 'JUNIT_TOO_LARGE');
  });
});

describe('convertJunitToQaEvidence', () => {
  test('pass / failure / error / skipped map to PASS / FAIL / FAIL / SKIP', () => {
    const result = convert(MIXED, {
      'AC-pass': ['api > returns 200'],
      'AC-failure': ['returns 404 for <missing> ids'],
      'AC-error': ['handles timeout'],
      'AC-skipped': ['rejects expired token'],
    });
    assert.equal(result.ok, true, JSON.stringify(result.errors));
    const results = byAc(result.evidence);
    assert.deepEqual(
      [...results.values()].map(({ acId, status }) => [acId, status]),
      [
        ['AC-pass', 'PASS'],
        ['AC-failure', 'FAIL'],
        ['AC-error', 'FAIL'],
        ['AC-skipped', 'SKIP'],
      ]
    );
    assert.deepEqual(results.get('AC-pass').attempts, [
      {
        startedAt: '2026-12-01T10:00:00Z',
        status: 'PASS',
        logRef: JUNIT_ARTIFACT_ID,
        assertions: { total: 0, passed: 0 },
        exitCode: null,
        exitCodeSource: 'JUnit XML does not record the exit code',
      },
    ]);
    assert.equal(results.get('AC-error').attempts[0].status, 'FAIL');
    assert.equal(results.get('AC-skipped').attempts, undefined);
    assert.equal(results.get('AC-skipped').notRunReason, undefined);
    assertAccepted(result.evidence);
  });

  test('self-reported fields stay unfilled', () => {
    const { evidence } = convert(MIXED, { 'AC-1': ['returns 200'] });
    assert.equal(evidence.execution, undefined);
    assert.equal(evidence.environment, undefined);
    assert.deepEqual(evidence.target.acceptanceCriteria, [{ id: 'AC-1' }]);
    assert.equal(evidence.verification[0].basis, undefined);
    assert.equal(evidence.artifacts.refs[0].sensitivity, undefined);
  });

  test('the JUnit file is the artifact, with the sha256 of its bytes', () => {
    const { evidence } = convert(MIXED, { 'AC-1': ['returns 200'] });
    assert.deepEqual(evidence.artifacts.refs, [
      {
        id: JUNIT_ARTIFACT_ID,
        root: 'repository',
        path: 'reports/junit.xml',
        sha256: createHash('sha256').update(MIXED).digest('hex'),
      },
    ]);
    const fromString = convert(MIXED.toString('utf8'), { 'AC-1': ['returns 200'] });
    assert.deepEqual(fromString.evidence.artifacts, evidence.artifacts);
  });

  test('a test absent from the report, a skipped test or no test never gives PASS', () => {
    const { evidence } = convert(MIXED, {
      'AC-missing': ['no such test'],
      'AC-pass-and-missing': ['returns 200', 'no such test'],
      'AC-pass-and-skipped': ['returns 200', 'rejects expired token'],
      'AC-pass-and-failure': ['returns 200', 'handles timeout', 'no such test'],
      'AC-empty': [],
    });
    const results = byAc(evidence);
    assert.deepEqual(
      [...results.values()].map(({ acId, status }) => [acId, status]),
      [
        ['AC-missing', 'NOT_RUN'],
        ['AC-pass-and-missing', 'NOT_RUN'],
        ['AC-pass-and-skipped', 'SKIP'],
        ['AC-pass-and-failure', 'FAIL'],
        ['AC-empty', 'NOT_RUN'],
      ]
    );
    assert.equal(results.get('AC-pass-and-missing').attempts, undefined);
    assert.ok(
      evidence.gaps.items.includes('AC-missing: NOT_RUN. not in the JUnit report: no such test')
    );
    assert.ok(evidence.gaps.items.includes('AC-empty: NOT_RUN. no test is mapped'));
    assertAccepted(evidence);
  });

  test('the AC link comes from the mapping only, never from test names', () => {
    const xml = '<testsuite name="s"><testcase name="AC-1 works"/><testcase name="x"/></testsuite>';
    const { evidence } = convert(xml, { 'AC-1': ['x'], 'AC-2': ['y'] });
    const results = byAc(evidence);
    assert.equal(results.get('AC-1').status, 'PASS');
    assert.equal(results.get('AC-2').status, 'NOT_RUN');
    assert.ok(
      evidence.gaps.items.includes('1 testcases in the JUnit report are not mapped to any AC')
    );
  });

  test('glob entries match the bare or the full name; * is the only wildcard', () => {
    const { evidence } = convert(MIXED, {
      'AC-auth': [{ glob: 'api > auth > *' }],
      'AC-returns': [{ glob: 'returns*' }],
      'AC-literal': [{ glob: 'returns ?00' }],
    });
    const results = byAc(evidence);
    assert.equal(results.get('AC-auth').status, 'SKIP');
    assert.equal(results.get('AC-returns').status, 'FAIL');
    assert.equal(results.get('AC-literal').status, 'NOT_RUN');
  });

  test('attempts are left out when a matched test has no usable timestamp', () => {
    const { evidence } = convert(MIXED, { 'AC-1': ['returns 200', 'renders header'] });
    assert.equal(evidence.verification[0].status, 'PASS');
    assert.equal(evidence.verification[0].attempts, undefined);
  });

  test('the earliest timestamp of the matched tests is the attempt start', () => {
    const { evidence } = convert(MIXED, { 'AC-1': ['accepts ✓ valid token', 'returns 200'] });
    assert.equal(evidence.verification[0].attempts[0].startedAt, '2026-12-01T10:05:00+09:00');
  });

  const invalidMappings = {
    'not an object': [],
    empty: {},
    'invalid AC id': { 'AC 1': ['x'] },
    'duplicate after normalization': { 'AC-1': ['x'], ' AC-1 ': ['y'] },
    'entries not an array': { 'AC-1': 'x' },
    'empty entry': { 'AC-1': [''] },
    'null entry': { 'AC-1': [null] },
    'unknown entry key': { 'AC-1': [{ pattern: 'x' }] },
    'extra entry key': { 'AC-1': [{ glob: 'x', name: 'y' }] },
    'too many entries': { 'AC-1': Array(JUNIT_LIMITS.mappingEntries + 1).fill('x') },
  };
  for (const [name, mapping] of Object.entries(invalidMappings)) {
    test(`mapping: ${name} is rejected`, () => {
      const result = convert(MIXED, mapping);
      assert.equal(result.ok, false);
      assert.equal(result.errors[0].code, 'JUNIT_MAPPING_INVALID');
    });
  }

  test('an artifact path the audit cannot read is rejected', () => {
    for (const artifact of [
      { root: 'repository', path: '/abs/junit.xml' },
      { root: 'repository', path: '../junit.xml' },
      { root: 'elsewhere', path: 'junit.xml' },
      undefined,
    ]) {
      const result = convert(MIXED, { 'AC-1': ['returns 200'] }, { artifact });
      assert.equal(result.errors[0].code, 'JUNIT_ARTIFACT_PATH_INVALID');
    }
  });

  test('an invalid target is reported with the validator reasonCode', () => {
    const result = convert(MIXED, { 'AC-1': ['returns 200'] }, { repository: 'not a repo' });
    assert.equal(result.ok, false);
    assert.deepEqual(
      result.errors.map((error) => error.code),
      ['QA_TARGET_REPOSITORY_INVALID']
    );
  });

  test('broken XML is reported, not thrown', () => {
    const result = convert('<testsuites>', { 'AC-1': ['x'] });
    assert.equal(result.errors[0].code, 'JUNIT_MALFORMED');
  });

  test('more ACs with gaps than gap items fit is clipped to the schema limit', () => {
    const mapping = Object.fromEntries(
      Array.from({ length: JUNIT_LIMITS.acceptanceCriteria }, (_, i) => [`AC-${i}`, ['none']])
    );
    const { evidence } = convert(MIXED, mapping);
    assert.equal(evidence.gaps.items.length, JUNIT_LIMITS.gapItems);
    assert.match(evidence.gaps.items.at(-1), /more gap items were omitted$/);
    assertAccepted(evidence);
  });
});

describe('no overstatement on the audit paths', () => {
  const dir = mkdtempSync(join(tmpdir(), 'qa-junit-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'junit.xml'), MIXED);
  const mapping = {
    'AC-pass': ['returns 200'],
    'AC-auth-pass': ['accepts ✓ valid token'],
    'AC-fail': ['handles timeout'],
    'AC-skip': ['rejects expired token'],
    'AC-missing': ['none'],
  };

  test('auditQaEvidence accepts the converted evidence and verifies nothing', async () => {
    const { evidence } = convert(MIXED, mapping, {
      artifact: { root: 'repository', path: 'junit.xml' },
    });
    const audit = await auditQaEvidence({
      evidence: JSON.stringify(evidence),
      population: undefined,
      observed: { head: REVISION, dirty: false, changedFiles: [] },
      roots: { repository: dir },
    });
    assert.equal(audit.accepted, true);
    assert.equal(audit.criteria.length, 5);
    assert.equal(audit.criteria.filter((criterion) => criterion.verified).length, 0);
  });

  test('even a known independence and a trusted population verify nothing', () => {
    const { evidence } = convert(MIXED, mapping);
    const population = determineAcPopulation({
      trusted: true,
      source: { path: 'ac.md', sha256: 'b'.repeat(64), approvalRef: 'approval' },
      criteria: Object.keys(mapping).map((id) => ({ id, required: true, expected: 'ok' })),
    });
    const checked = checkQaEvidence(JSON.stringify(evidence), { population });
    const result = judgeQaEvidence({
      checked,
      population,
      observed: { head: REVISION, dirty: false, changedFiles: [] },
      artifactResolutions: new Map([
        [
          JUNIT_ARTIFACT_ID,
          {
            state: 'ok',
            sha256: createHash('sha256').update(MIXED).digest('hex'),
            size: MIXED.length,
          },
        ],
      ]),
      independence: 'known',
    });
    assert.equal(result.accepted, true);
    assert.deepEqual(result.projection, { total: 5, verified: 0, unverified: 5 });
    const pass = result.criteria.find((criterion) => criterion.acId === 'AC-pass');
    assert.deepEqual(pass.reasonCodes, [
      'QA_VERIFICATION_BASIS_MISSING',
      'QA_VERIFICATION_ASSERTIONS_MISSING',
      'QA_EXECUTION_COMMAND_MISSING',
      'QA_EXECUTION_EXIT_CODE_UNKNOWN',
      'QA_TARGET_EXPECTED_SOURCE_MISSING',
      'QA_EXECUTION_RUNNER_MISSING',
      'QA_ENVIRONMENT_INCOMPLETE',
      'QA_TARGET_EXPECTED_MISSING',
    ]);
  });
});

describe('buildQaEvidenceSkeleton', () => {
  test('every AC is NOT_RUN with no reason, and the validator accepts it', async () => {
    const result = buildQaEvidenceSkeleton({
      repository: REPOSITORY,
      subjectRevision: REVISION.toUpperCase(),
      acIds: ['AC-1', ' AC-2 '],
    });
    assert.equal(result.ok, true);
    assert.equal(result.evidence.target.subjectRevision, REVISION);
    assert.deepEqual(result.evidence.verification, [
      { acId: 'AC-1', status: 'NOT_RUN' },
      { acId: 'AC-2', status: 'NOT_RUN' },
    ]);
    assert.equal(result.evidence.artifacts, undefined);
    assertAccepted(result.evidence);

    const audit = await auditQaEvidence({
      evidence: JSON.stringify(result.evidence),
      population: undefined,
      observed: { head: REVISION, dirty: false, changedFiles: [] },
    });
    assert.equal(audit.criteria.filter((criterion) => criterion.verified).length, 0);
    assert.deepEqual(audit.criteria[0].records, [
      'QA_VERIFICATION_REASON_MISSING',
      'QA_CONTROL_MISSING',
    ]);
  });

  test('invalid, duplicate or missing AC ids are rejected', () => {
    for (const acIds of [[], ['AC 1'], ['AC-1', 'AC-1'], undefined]) {
      const result = buildQaEvidenceSkeleton({
        repository: REPOSITORY,
        subjectRevision: REVISION,
        acIds,
      });
      assert.equal(result.errors[0].code, 'SKELETON_AC_INVALID');
    }
  });

  test('a short SHA is reported with the validator reasonCode', () => {
    const result = buildQaEvidenceSkeleton({
      repository: REPOSITORY,
      subjectRevision: 'abc1234',
      acIds: ['AC-1'],
    });
    assert.deepEqual(
      result.errors.map((error) => error.code),
      ['QA_TARGET_REVISION_INVALID']
    );
  });
});

describe('scripts/qa-evidence-from-junit.mjs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'qa-junit-cli-'));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const junitPath = join(dir, 'junit.xml');
  const mapPath = join(dir, 'map.json');
  writeFileSync(junitPath, NODE_TEST);
  writeFileSync(mapPath, JSON.stringify({ 'AC-1': ['login > accepts valid password'] }));
  const run = (argv) => {
    const out = [];
    const err = [];
    const code = main(argv, { stdout: (t) => out.push(t), stderr: (t) => err.push(t) });
    return { code, stdout: out.join(''), stderr: err.join('') };
  };
  const target = ['--repository', REPOSITORY, '--revision', REVISION];

  test('--skeleton writes the skeleton to stdout', () => {
    const { code, stdout } = run(['--skeleton', ...target, '--ac', 'AC-1', '--ac', 'AC-2']);
    assert.equal(code, 0);
    assert.equal(JSON.parse(stdout).verification.length, 2);
  });

  test('--map converts the report and writes a new --output file', () => {
    const output = join(dir, 'evidence.json');
    const argv = [
      '--map',
      mapPath,
      '--junit',
      junitPath,
      '--artifact-path',
      'junit.xml',
      ...target,
      '--output',
      output,
    ];
    assert.equal(run(argv).code, 0);
    const evidence = JSON.parse(readFileSync(output, 'utf8'));
    assert.equal(evidence.verification[0].status, 'PASS');
    assertAccepted(evidence);
    const again = run(argv);
    assert.equal(again.code, 1);
    assert.match(again.stderr, /Cannot write/);
  });

  test('an absolute --junit path needs --artifact-path', () => {
    const { code, stderr } = run(['--map', mapPath, '--junit', junitPath, ...target]);
    assert.equal(code, 1);
    assert.match(stderr, /^JUNIT_ARTIFACT_PATH_INVALID:/);
  });

  test('a missing input file exits 1', () => {
    const { code } = run(['--map', mapPath, '--junit', join(dir, 'absent.xml'), ...target]);
    assert.equal(code, 1);
  });

  const usage = {
    'no mode': [...target],
    'both modes': ['--skeleton', '--map', mapPath, ...target, '--ac', 'AC-1'],
    'no revision': ['--skeleton', '--repository', REPOSITORY, '--ac', 'AC-1'],
    'unknown option': ['--skeleton', ...target, '--ac', 'AC-1', '--bogus'],
  };
  for (const [name, argv] of Object.entries(usage)) {
    test(`usage error: ${name} exits 2`, () => {
      assert.equal(run(argv).code, 2);
    });
  }
});
