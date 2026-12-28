// QA evidence skeleton and JUnit conversion (src/lib/qa-evidence-junit.mjs) against
// docs/development/qa-evidence-contract.md. Outputs are checked with the existing validator
// (src/lib/qa-evidence.mjs), never with a re-derived copy of its rules.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { release, tmpdir } from 'node:os';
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
// Same condition as tests/qa-evidence.test.mjs: only macOS 11+ opens artifacts (§3.5).
const CAN_READ_ARTIFACTS = process.platform === 'darwin' && Number.parseInt(release(), 10) >= 20;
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

  test('a suite or testcase name over the length limit is rejected', () => {
    const limit = JUNIT_LIMITS.nameLength;
    const suite = (name) => `<testsuite name="${name}"><testcase name="t"/></testsuite>`;
    const testcase = (name) => `<testsuite><testcase name="${name}"/></testsuite>`;
    for (const build of [suite, testcase]) {
      assert.equal(parseJunitXml(build('n'.repeat(limit))).ok, true);
      assert.equal(parseJunitXml(build('n'.repeat(limit + 1))).errors[0].code, 'JUNIT_TOO_LARGE');
    }
    // The reported shape: a 4 MB suite name that every testcase would copy into its full name.
    const huge = `<testsuite name="${'s'.repeat(4_000_000)}">${'<testcase name="t"/>'.repeat(500)}</testsuite>`;
    assert.equal(parseJunitXml(huge).errors[0].code, 'JUNIT_TOO_LARGE');
  });

  test('full names are bounded in total: the limit is accepted and one more testcase is not', () => {
    const suiteName = 's'.repeat(JUNIT_LIMITS.nameLength);
    const fullLength = suiteName.length + ' > '.length + 1;
    const fits = Math.floor(JUNIT_LIMITS.fullNameChars / fullLength);
    const report = (count) =>
      `<testsuite name="${suiteName}">${'<testcase name="t"/>'.repeat(count)}</testsuite>`;
    assert.equal(parseJunitXml(report(fits)).ok, true);
    assert.equal(parseJunitXml(report(fits + 1)).errors[0].code, 'JUNIT_TOO_LARGE');
  });

  test('a status or result attribute that is not a run never reads as pass', () => {
    const parsed = parseJunitXml(
      '<testsuite name="g">' +
        '<testcase name="DISABLED_t" status="notrun" result="suppressed"/>' +
        '<testcase name="skipped" status="run" result="skipped"/>' +
        '<testcase name="unknown" status="weird"/>' +
        '<testcase name="ran" status="run" result="completed"/>' +
        '<testcase name="passed" result="PASSED"/>' +
        '<testcase name="failed" status="run"><failure message="x"/></testcase>' +
        '</testsuite>'
    );
    assert.deepEqual(
      parsed.testcases.map(({ name, outcome }) => [name, outcome]),
      [
        ['DISABLED_t', 'skipped'],
        ['skipped', 'skipped'],
        ['unknown', 'skipped'],
        ['ran', 'pass'],
        ['passed', 'pass'],
        ['failed', 'failure'],
      ]
    );
  });

  test('a failure or error directly under a suite fails every testcase in it', () => {
    const parsed = parseJunitXml(
      '<testsuites>' +
        '<testsuite name="a"><testcase name="before"/>' +
        '<testsuite name="inner"><testcase name="nested"/></testsuite>' +
        '<failure message="beforeAll failed"/><testcase name="after"/></testsuite>' +
        '<testsuite name="b"><testcase name="other"/></testsuite>' +
        '<testsuite name="c"><error message="crash"/><testcase name="erred"><error/></testcase>' +
        '</testsuite></testsuites>'
    );
    assert.deepEqual(
      parsed.testcases.map(({ fullName, outcome, suiteFailed }) => [
        fullName,
        outcome,
        !!suiteFailed,
      ]),
      [
        ['a > before', 'failure', true],
        ['a > inner > nested', 'failure', true],
        ['a > after', 'failure', true],
        ['b > other', 'pass', false],
        ['c > erred', 'error', true],
      ]
    );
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
        assertions: null,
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
    assert.ok(
      evidence.gaps.items.includes(
        'AC-1: attempts are left out because 1 of 2 matched testcases have no valid testsuite ' +
          'timestamp with a time-zone offset. Give the run start time with --started-at to ' +
          'record them.'
      )
    );
  });

  test('the first gap keeps the time warning when earlier gaps fill the limit', () => {
    const mapping = Object.fromEntries(
      Array.from({ length: JUNIT_LIMITS.gapItems }, (_, i) => ['AC-' + i, ['absent-' + i]])
    );
    mapping['AC-last'] = ['renders header'];
    const { evidence } = convert(MIXED, mapping);
    const last = byAc(evidence).get('AC-last');
    assert.equal(last.status, 'PASS');
    assert.equal(last.attempts, undefined);
    assert.match(evidence.gaps.items.at(-1), /omitted/);
    assert.match(evidence.gaps.items[0], /Missing startedAt for 1 AC\. Supply --started-at/);
    assertAccepted(evidence);
  });

  test('startedAt fills the attempt for testcases whose suite has no timestamp', () => {
    const startedAt = '2026-12-02T09:00:00+09:00';
    const result = convert(MIXED, { 'AC-1': ['renders header'] }, { startedAt });
    assert.equal(result.ok, true, JSON.stringify(result.errors));
    assert.deepEqual(result.evidence.verification[0].attempts, [
      {
        startedAt,
        status: 'PASS',
        logRef: JUNIT_ARTIFACT_ID,
        assertions: null,
        exitCode: null,
        exitCodeSource: 'JUnit XML does not record the exit code',
      },
    ]);
    assert.ok(!result.evidence.gaps.items.some((item) => item.includes('--started-at')));
    assertAccepted(result.evidence);
  });

  test('a suite timestamp wins over startedAt for its own testcases', () => {
    const earlier = '2026-11-01T00:00:00Z';
    const own = convert(MIXED, { 'AC-1': ['returns 200'] }, { startedAt: earlier });
    assert.equal(own.evidence.verification[0].attempts[0].startedAt, '2026-12-01T10:00:00Z');
    // With a timestamped and an untimestamped testcase, the earliest of the two times is used.
    const mixed = convert(
      MIXED,
      { 'AC-1': ['returns 200', 'renders header'] },
      { startedAt: earlier }
    );
    assert.equal(mixed.evidence.verification[0].attempts[0].startedAt, earlier);
    const later = convert(
      MIXED,
      { 'AC-1': ['returns 200', 'renders header'] },
      { startedAt: '2026-12-31T00:00:00Z' }
    );
    assert.equal(later.evidence.verification[0].attempts[0].startedAt, '2026-12-01T10:00:00Z');
  });

  test('impossible suite dates leave attempts out unless an explicit start is available', () => {
    const mapping = { 'AC-1': ['t'] };
    const startedAt = '2026-01-01T00:00:00Z';
    for (const day of [
      '1900-02-29',
      '2026-02-29',
      '2026-02-30',
      '2026-02-31',
      '2026-02-32',
      '2026-04-31',
      '2026-13-01',
      '2026-01-00',
    ]) {
      const xml = `<testsuite timestamp="${day}T01:00:00Z"><testcase name="t"/></testsuite>`;
      const missing = convert(xml, mapping, { command: 'test', exitCode: 0 });
      assert.equal(missing.ok, true, day);
      assert.equal(missing.evidence.verification[0].attempts, undefined, day);
      assert.match(missing.evidence.gaps.items[0], /Missing startedAt/, day);
      assert.match(missing.evidence.gaps.items[1], /no valid testsuite timestamp/, day);
      const supplied = convert(xml, mapping, { startedAt });
      assert.equal(supplied.ok, true, day);
      assert.equal(supplied.evidence.verification[0].attempts[0].startedAt, startedAt, day);
    }
  });

  test('24:00 is not a suite timestamp even when Date.parse normalizes it', () => {
    const startedAt = '2026-01-31T23:59:59Z';
    for (const timestamp of ['2026-01-31T24:00:00Z', '2026-01-31T24:00:00.000+09:00']) {
      const xml = `<testsuite timestamp="${timestamp}"><testcase name="t"/></testsuite>`;
      const mapping = { 'AC-1': ['t'] };
      const supplied = convert(xml, mapping, { startedAt });
      assert.equal(supplied.ok, true);
      assert.equal(supplied.evidence.verification[0].attempts[0].startedAt, startedAt);
      const missing = convert(xml, mapping);
      assert.equal(missing.ok, true);
      assert.equal(missing.evidence.verification[0].attempts, undefined);
      assert.match(missing.evidence.gaps.items[0], /Missing startedAt/);
    }
  });

  test('a valid ancestor wins over fallback when the inner suite date is impossible', () => {
    const xml =
      '<testsuite timestamp="2000-02-29T23:59:59.123-10:00">' +
      '<testsuite timestamp="2100-02-29T12:00:00Z"><testcase name="t"/></testsuite></testsuite>';
    const result = convert(xml, { 'AC-1': ['t'] }, { startedAt: '2026-01-01T00:00:00Z' });
    assert.equal(result.ok, true);
    assert.equal(
      result.evidence.verification[0].attempts[0].startedAt,
      '2000-02-29T23:59:59.123-10:00'
    );
  });

  test('validate the written calendar date before applying the UTC offset', () => {
    for (const timestamp of [
      '2024-02-29T00:01:00+14:00',
      '2026-04-30T23:59:59-08:00',
      '0096-02-29T12:00:00Z',
    ]) {
      const xml = `<testsuite timestamp="${timestamp}"><testcase name="t"/></testsuite>`;
      const result = convert(xml, { 'AC-1': ['t'] });
      assert.equal(result.ok, true, timestamp);
      assert.equal(result.evidence.verification[0].attempts[0].startedAt, timestamp);
    }
  });

  test('an invalid startedAt is an error, never ignored', () => {
    for (const startedAt of [
      null,
      '',
      '2026-12-01T10:00:00',
      '2026-12-01',
      '2026-13-45T10:00:00Z',
      '2026-02-30T10:00:00Z',
      '2026-01-31T24:00:00Z',
      '2026-01-31T24:00:00.000+09:00',
      ' 2026-12-01T10:00:00Z',
      42,
    ]) {
      const result = convert(MIXED, { 'AC-1': ['renders header'] }, { startedAt });
      assert.equal(result.ok, false, String(startedAt));
      assert.equal(result.errors[0].code, 'JUNIT_STARTED_AT_INVALID');
    }
  });

  const UNFILLED_ALL =
    'Converted from JUnit XML. Expected values, basis, assertions, command, exit code, ' +
    'execution.runner and environment.os are not in JUnit and are left unfilled.';

  test('without command and exitCode, attempts and the first gap stay as before', () => {
    const { evidence } = convert(MIXED, { 'AC-1': ['returns 200'] });
    const [attempt] = evidence.verification[0].attempts;
    assert.equal('command' in attempt, false);
    assert.equal(attempt.exitCode, null);
    assert.equal(attempt.exitCodeSource, 'JUnit XML does not record the exit code');
    assert.equal(evidence.gaps.items[0], UNFILLED_ALL);
  });

  test('command and exitCode fill every attempt and leave the first gap', () => {
    const result = convert(
      MIXED,
      { 'AC-pass': ['api > returns 200'], 'AC-fail': ['handles timeout'] },
      { command: 'npm test -- --reporter=junit', exitCode: 1 }
    );
    assert.equal(result.ok, true, JSON.stringify(result.errors));
    for (const { attempts } of result.evidence.verification) {
      assert.equal(attempts.length, 1);
      assert.equal(attempts[0].command, 'npm test -- --reporter=junit');
      assert.equal(attempts[0].exitCode, 1);
      assert.equal(
        attempts[0].exitCodeSource,
        'Given by the caller as the exit code of the whole test run, not of this AC'
      );
    }
    assert.equal(
      result.evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, execution.runner and ' +
        'environment.os are not in JUnit and are left unfilled.'
    );
    assertAccepted(result.evidence);
  });

  test('only the given one of command and exitCode is filled', () => {
    const commandOnly = convert(MIXED, { 'AC-1': ['returns 200'] }, { command: 'npm test' });
    const [withCommand] = commandOnly.evidence.verification[0].attempts;
    assert.equal(withCommand.command, 'npm test');
    assert.equal(withCommand.exitCode, null);
    assert.equal(withCommand.exitCodeSource, 'JUnit XML does not record the exit code');
    assert.equal(
      commandOnly.evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, exit code, ' +
        'execution.runner and environment.os are not in JUnit and are left unfilled.'
    );

    const exitCodeOnly = convert(MIXED, { 'AC-1': ['returns 200'] }, { exitCode: 0 });
    const [withExitCode] = exitCodeOnly.evidence.verification[0].attempts;
    assert.equal('command' in withExitCode, false);
    assert.equal(withExitCode.exitCode, 0);
    assert.equal(
      exitCodeOnly.evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, command, ' +
        'execution.runner and environment.os are not in JUnit and are left unfilled.'
    );
    assertAccepted(commandOnly.evidence);
    assertAccepted(exitCodeOnly.evidence);
  });

  test('a given command and exitCode dropped with left-out attempts stay in the first gap', () => {
    const { evidence } = convert(
      MIXED,
      { 'AC-1': ['renders header'] },
      { command: 'npm test', exitCode: 1 }
    );
    assert.equal(evidence.verification[0].attempts, undefined);
    assert.equal(
      evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, command, exit code, ' +
        'execution.runner and environment.os are not in JUnit and are left unfilled. ' +
        'Missing startedAt for 1 AC. Supply --started-at. ' +
        'The given command and exit code are not recorded for the 1 AC whose attempts are ' +
        'left out.'
    );
    assertAccepted(evidence);
  });

  test('the count of ACs whose attempts are left out is in the first gap', () => {
    const { evidence } = convert(
      NODE_TEST,
      { 'AC-1': ['accepts valid password'], 'AC-2': ['top level throws'] },
      { command: 'npm test' }
    );
    assert.deepEqual(
      evidence.verification.map(({ status, attempts }) => [status, attempts]),
      [
        ['PASS', undefined],
        ['FAIL', undefined],
      ]
    );
    assert.match(evidence.gaps.items[0], /Missing startedAt for 2 ACs/);
    assert.match(
      evidence.gaps.items[0],
      / The given command is not recorded for the 2 ACs whose attempts are left out\.$/
    );
  });

  test('a given command and exitCode with no attempt in any AC stay in the first gap', () => {
    for (const mapping of [
      { 'AC-1': ['rejects expired token'] },
      { 'AC-1': ['not in the report'] },
    ]) {
      const { evidence } = convert(MIXED, mapping, { command: 'npm test', exitCode: 0 });
      assert.equal(evidence.verification[0].attempts, undefined);
      assert.equal(
        evidence.gaps.items[0],
        'Converted from JUnit XML. Expected values, basis, assertions, command, exit code, ' +
          'execution.runner and environment.os are not in JUnit and are left unfilled. ' +
          'The given command and exit code are not recorded for any AC, because no AC has ' +
          'an attempt.'
      );
      assertAccepted(evidence);
    }
  });

  test('when only some ACs lose their attempts, the first gap says the others recorded them', () => {
    const { evidence } = convert(
      MIXED,
      { 'AC-1': ['returns 200'], 'AC-2': ['renders header'] },
      { command: 'npm test', exitCode: 0 }
    );
    assert.equal(byAc(evidence).get('AC-1').attempts[0].command, 'npm test');
    assert.equal(byAc(evidence).get('AC-2').attempts, undefined);
    assert.equal(
      evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, command, exit code, ' +
        'execution.runner and environment.os are not in JUnit and are left unfilled. ' +
        'Missing startedAt for 1 AC. Supply --started-at. ' +
        'The given command and exit code are not recorded for the 1 AC whose attempts are ' +
        'left out (recorded in the attempts of the other ACs).'
    );
    assertAccepted(evidence);
  });

  test('a SKIP AC without attempts beside an AC with attempts leaves the first gap as is', () => {
    const { evidence } = convert(
      MIXED,
      { 'AC-1': ['returns 200'], 'AC-2': ['rejects expired token'] },
      { command: 'npm test', exitCode: 0 }
    );
    assert.equal(byAc(evidence).get('AC-2').status, 'SKIP');
    assert.equal(
      evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, execution.runner and ' +
        'environment.os are not in JUnit and are left unfilled.'
    );
  });

  test('with startedAt, a given command and exitCode are recorded and not in the first gap', () => {
    const { evidence } = convert(
      MIXED,
      { 'AC-1': ['renders header'] },
      { command: 'npm test', exitCode: 1, startedAt: '2026-12-02T09:00:00+09:00' }
    );
    assert.equal(evidence.verification[0].attempts[0].command, 'npm test');
    assert.equal(evidence.verification[0].attempts[0].exitCode, 1);
    assert.equal(
      evidence.gaps.items[0],
      'Converted from JUnit XML. Expected values, basis, assertions, execution.runner and ' +
        'environment.os are not in JUnit and are left unfilled.'
    );
  });

  test('an invalid command is an error, never ignored', () => {
    for (const command of [null, '', '   ', 42, 'x'.repeat(JUNIT_LIMITS.commandLength + 1)]) {
      const result = convert(MIXED, { 'AC-1': ['returns 200'] }, { command });
      assert.equal(result.ok, false, String(command).slice(0, 20));
      assert.equal(result.errors[0].code, 'JUNIT_COMMAND_INVALID');
    }
    // The limit counts code points, as the schema's maxLength does.
    for (const command of [
      'x'.repeat(JUNIT_LIMITS.commandLength),
      '😀'.repeat(JUNIT_LIMITS.commandLength),
    ]) {
      const result = convert(MIXED, { 'AC-1': ['returns 200'] }, { command });
      assert.equal(result.ok, true, JSON.stringify(result.errors));
    }
  });

  test('an invalid exitCode is an error, never ignored', () => {
    for (const exitCode of [
      null,
      '0',
      1.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      -2_147_483_649,
      4_294_967_296,
    ]) {
      const result = convert(MIXED, { 'AC-1': ['returns 200'] }, { exitCode });
      assert.equal(result.ok, false, String(exitCode));
      assert.equal(result.errors[0].code, 'JUNIT_EXIT_CODE_INVALID');
    }
    for (const exitCode of [-2_147_483_648, 4_294_967_295, 3_221_225_477]) {
      const result = convert(MIXED, { 'AC-1': ['returns 200'] }, { exitCode });
      assert.equal(result.ok, true, JSON.stringify(result.errors));
      assert.equal(result.evidence.verification[0].attempts[0].exitCode, exitCode);
    }
  });

  test('the command and exitCode limits are the schema limits', () => {
    const schema = JSON.parse(
      readFileSync(new URL('../schemas/qa-evidence.schema.json', import.meta.url), 'utf8')
    );
    const { command, exitCode } = schema.$defs.attempt.properties;
    assert.equal(JUNIT_LIMITS.commandLength, command.maxLength);
    assert.equal(JUNIT_LIMITS.exitCodeMin, exitCode.minimum);
    assert.equal(JUNIT_LIMITS.exitCodeMax, exitCode.maximum);
  });

  test('the earliest timestamp of the matched tests is the attempt start', () => {
    const { evidence } = convert(MIXED, { 'AC-1': ['accepts ✓ valid token', 'returns 200'] });
    assert.equal(evidence.verification[0].attempts[0].startedAt, '2026-12-01T10:05:00+09:00');
  });

  test('a GoogleTest notrun testcase gives SKIP, not PASS', () => {
    const xml =
      '<testsuites><testsuite name="Suite">' +
      '<testcase name="DISABLED_t" status="notrun" result="suppressed" classname="Suite"/>' +
      '</testsuite></testsuites>';
    const { evidence } = convert(xml, { 'AC-1': ['Suite > DISABLED_t'] });
    assert.equal(evidence.verification[0].status, 'SKIP');
    assert.ok(evidence.gaps.items.includes('AC-1: SKIP. skipped: Suite > DISABLED_t'));
  });

  test('a suite-level failure turns the AC to FAIL and says why', () => {
    const xml = '<testsuite name="s"><testcase name="ok"/><failure message="setup"/></testsuite>';
    const { evidence } = convert(xml, { 'AC-1': ['ok'] });
    assert.equal(evidence.verification[0].status, 'FAIL');
    assert.ok(evidence.gaps.items.includes('AC-1: FAIL. failure: s > ok (suite-level failure)'));
  });

  test('every AC with matches lists the testcases it matched, after the problems', () => {
    const { evidence } = convert(MIXED, {
      'AC-pass': [{ glob: 'api > *' }],
      'AC-missing': ['none'],
    });
    const items = evidence.gaps.items;
    const matched = items.findIndex((item) => item.startsWith('AC-pass matched'));
    assert.equal(
      items[matched],
      'AC-pass matched 5 testcases: api > returns 200; api > returns 404 for <missing> ids; ' +
        'api > handles timeout; api > auth > rejects expired token; ' +
        'api > auth > accepts ✓ valid token'
    );
    assert.ok(matched > items.indexOf('AC-missing: NOT_RUN. not in the JUnit report: none'));
    assert.ok(!items.some((item) => item.startsWith('AC-missing matched')));
  });

  test('mapping entries times testcases over the limit is rejected before matching', () => {
    const testcases = Math.floor(JUNIT_LIMITS.matchPairs / JUNIT_LIMITS.mappingEntries);
    const report = (count) => `<testsuite>${'<testcase name="t"/>'.repeat(count)}</testsuite>`;
    const mapping = { 'AC-1': Array(JUNIT_LIMITS.mappingEntries).fill('t') };
    assert.equal(convert(report(testcases), mapping).ok, true);
    const over = convert(report(testcases + 1), mapping);
    assert.equal(over.ok, false);
    assert.equal(over.errors[0].code, 'JUNIT_TOO_LARGE');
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
    'too many entries in the object form': {
      'AC-1': { tests: Array(JUNIT_LIMITS.mappingEntries + 1).fill('x') },
    },
    'object without tests': { 'AC-1': { basis: 'verified' } },
    'unknown key in the object form': { 'AC-1': { tests: ['x'], layer: 'api' } },
    'unknown basis': { 'AC-1': { tests: ['x'], basis: 'checked' } },
    'expected is not an object': { 'AC-1': { tests: ['x'], expected: 'ok' } },
    'expected without a value': { 'AC-1': { tests: ['x'], expected: { source: 'derived' } } },
    'blank expected value': { 'AC-1': { tests: ['x'], expected: { value: ' ' } } },
    'expected value over the limit': {
      'AC-1': {
        tests: ['x'],
        expected: { value: 'x'.repeat(JUNIT_LIMITS.expectedValueLength + 1) },
      },
    },
    'unknown expected key': { 'AC-1': { tests: ['x'], expected: { value: 'ok', sourceRef: 'a' } } },
    'unknown expected source': {
      'AC-1': { tests: ['x'], expected: { value: 'ok', source: 'spec' } },
    },
    'sourcePath without source': {
      'AC-1': { tests: ['x'], expected: { value: 'ok', sourcePath: 'spec.md' } },
    },
    'sourcePath outside the repository': {
      'AC-1': {
        tests: ['x'],
        expected: { value: 'ok', source: 'sourced', sourcePath: '../spec.md' },
      },
    },
  };
  for (const [name, mapping] of Object.entries(invalidMappings)) {
    test(`mapping: ${name} is rejected`, () => {
      const result = convert(MIXED, mapping);
      assert.equal(result.ok, false);
      assert.equal(result.errors[0].code, 'JUNIT_MAPPING_INVALID');
    });
  }

  test('expected and basis in the mapping are written as given', () => {
    const spec = Buffer.from('spec');
    const sourced = { value: 'returns HTTP 200', source: 'sourced', sourcePath: 'docs/spec.md' };
    const read = [];
    const { evidence } = convert(
      MIXED,
      {
        'AC-1': { tests: ['returns 200'], expected: sourced, basis: 'verified' },
        'AC-2': { tests: ['accepts ✓ valid token'], expected: sourced },
        'AC-3': { tests: ['handles timeout'], expected: { value: 'times out' }, basis: 'explore' },
        'AC-4': ['returns 200'],
      },
      { readSource: (path) => (read.push(path), spec) }
    );
    assertAccepted(evidence);
    const expected = {
      value: 'returns HTTP 200',
      source: 'sourced',
      sourceRef: 'expected-source-1',
    };
    assert.deepEqual(evidence.target.acceptanceCriteria, [
      { id: 'AC-1', expected },
      { id: 'AC-2', expected },
      { id: 'AC-3', expected: { value: 'times out' } },
      { id: 'AC-4' },
    ]);
    assert.deepEqual(
      evidence.verification.map(({ status, basis }) => [status, basis]),
      [
        ['PASS', 'verified'],
        ['PASS', undefined],
        ['FAIL', 'explore'],
        ['PASS', undefined],
      ]
    );
    assert.deepEqual(read, ['docs/spec.md']);
    assert.deepEqual(evidence.artifacts.refs.slice(1), [
      {
        id: 'expected-source-1',
        root: 'repository',
        path: 'docs/spec.md',
        sha256: createHash('sha256').update(spec).digest('hex'),
      },
    ]);
    assert.match(
      evidence.gaps.items[0],
      /Expected values for 1 of 4 ACs, expected.source for 1 of 4 ACs, basis for 2 of 4 ACs, assertions, .* Self-reported by the caller: expected values and basis\./
    );
  });

  test('a SKIP or NOT_RUN result has no basis even when the mapping gives one', () => {
    const { evidence } = convert(MIXED, {
      'AC-skip': { tests: ['rejects expired token'], basis: 'verified' },
      'AC-missing': { tests: ['none'], basis: 'verified' },
    });
    for (const result of evidence.verification) assert.equal('basis' in result, false);
    assert.match(evidence.gaps.items[0], /Expected values, basis, assertions, /);
    assert.doesNotMatch(evidence.gaps.items[0], /Self-reported/);

    const mixed = convert(MIXED, {
      'AC-pass': { tests: ['returns 200'], basis: 'verified' },
      'AC-missing': { tests: ['none'], basis: 'verified' },
    });
    assert.match(mixed.evidence.gaps.items[0], /basis for 1 of 2 ACs/);
    assert.match(mixed.evidence.gaps.items[0], /Self-reported by the caller: basis\./);
  });

  test('the object form with only tests converts as the array form', () => {
    assert.deepEqual(
      convert(MIXED, { 'AC-1': { tests: ['returns 200'] } }),
      convert(MIXED, { 'AC-1': ['returns 200'] })
    );
  });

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
    // The declared sha256 is the one the reader computes; where the platform cannot read
    // artifacts at all they are unresolved instead (§3.5).
    assert.deepEqual(audit.artifacts, [
      CAN_READ_ARTIFACTS
        ? { id: JUNIT_ARTIFACT_ID, state: 'ok' }
        : { id: JUNIT_ARTIFACT_ID, state: 'unresolved' },
    ]);
    const codes = audit.criteria.flatMap((criterion) => criterion.reasonCodes);
    assert.ok(!codes.includes('QA_ARTIFACT_HASH_MISMATCH'));
    assert.equal(codes.includes('QA_ARTIFACT_UNRESOLVED'), !CAN_READ_ARTIFACTS);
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

  test('with every field the caller can give, only the assertion count keeps an AC unverified', () => {
    const { evidence } = convert(
      MIXED,
      {
        'AC-pass': {
          tests: ['returns 200'],
          expected: { value: 'ok', source: 'sourced', sourcePath: 'spec.md' },
          basis: 'verified',
        },
      },
      { command: 'npm test', exitCode: 0, runner: 'node', os: 'linux', readSource: () => MIXED }
    );
    assert.match(evidence.gaps.items[0], /^Converted from JUnit XML\. assertions are not in JUnit/);
    const population = determineAcPopulation({
      trusted: true,
      source: { path: 'ac.md', sha256: 'b'.repeat(64), approvalRef: 'approval' },
      criteria: [{ id: 'AC-pass', required: true, expected: 'ok' }],
    });
    const resolution = {
      state: 'ok',
      sha256: createHash('sha256').update(MIXED).digest('hex'),
      size: MIXED.length,
    };
    const result = judgeQaEvidence({
      checked: checkQaEvidence(JSON.stringify(evidence), { population }),
      population,
      observed: { head: REVISION, dirty: false, changedFiles: [] },
      artifactResolutions: new Map(evidence.artifacts.refs.map(({ id }) => [id, resolution])),
      independence: 'known',
    });
    assert.equal(result.projection.verified, 0);
    assert.deepEqual(result.criteria[0].reasonCodes, [
      'QA_VERIFICATION_ASSERTIONS_MISSING',
      'QA_TARGET_EXPECTED_SOURCE_UNTRUSTED',
    ]);
  });

  test('a given command and run exit code clear the two execution reasons, and a run exit code that disagrees with an AC is a mismatch, not corrected', () => {
    const population = determineAcPopulation({
      trusted: true,
      source: { path: 'ac.md', sha256: 'b'.repeat(64), approvalRef: 'approval' },
      criteria: Object.keys(mapping).map((id) => ({ id, required: true, expected: 'ok' })),
    });
    const judge = (exitCode) => {
      const { evidence } = convert(MIXED, mapping, { command: 'npm test', exitCode });
      const result = judgeQaEvidence({
        checked: checkQaEvidence(JSON.stringify(evidence), { population }),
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
      assert.equal(result.projection.verified, 0);
      return {
        evidence,
        codes: (acId) => result.criteria.find((criterion) => criterion.acId === acId).reasonCodes,
      };
    };

    // The run failed (AC-fail), so its exit code is 1 for every AC, the passing ones included.
    const failedRun = judge(1);
    const pass = failedRun.evidence.verification.find((result) => result.acId === 'AC-pass');
    assert.equal(pass.status, 'PASS');
    assert.equal(pass.attempts[0].status, 'PASS');
    assert.equal(pass.attempts[0].exitCode, 1);
    for (const acId of ['AC-pass', 'AC-fail']) {
      assert.ok(!failedRun.codes(acId).includes('QA_EXECUTION_COMMAND_MISSING'), acId);
      assert.ok(!failedRun.codes(acId).includes('QA_EXECUTION_EXIT_CODE_UNKNOWN'), acId);
    }
    assert.ok(failedRun.codes('AC-pass').includes('QA_EXECUTION_EXIT_CODE_MISMATCH'));
    assert.ok(!failedRun.codes('AC-fail').includes('QA_EXECUTION_EXIT_CODE_MISMATCH'));

    const passedRun = judge(0);
    assert.ok(!passedRun.codes('AC-pass').includes('QA_EXECUTION_EXIT_CODE_MISMATCH'));
    assert.ok(passedRun.codes('AC-fail').includes('QA_EXECUTION_EXIT_CODE_MISMATCH'));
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

  test('a mapping gives its ACs as NOT_RUN, with their tests in gaps and expected kept', () => {
    const { ok, evidence } = buildQaEvidenceSkeleton({
      repository: REPOSITORY,
      subjectRevision: REVISION,
      mapping: {
        'AC-1': ['login > ok', { glob: 'api > *' }],
        'AC-2': [],
        'AC-3': {
          tests: ['x'],
          expected: { value: 'v', source: 'sourced', sourcePath: 'docs/spec.md' },
          basis: 'verified',
        },
      },
      readSource: () => Buffer.from('spec'),
    });
    assert.equal(ok, true);
    assertAccepted(evidence);
    assert.deepEqual(evidence.verification, [
      { acId: 'AC-1', status: 'NOT_RUN' },
      { acId: 'AC-2', status: 'NOT_RUN' },
      { acId: 'AC-3', status: 'NOT_RUN' },
    ]);
    assert.deepEqual(evidence.target.acceptanceCriteria, [
      { id: 'AC-1' },
      { id: 'AC-2' },
      { id: 'AC-3', expected: { value: 'v', source: 'sourced', sourceRef: 'expected-source-1' } },
    ]);
    assert.deepEqual(evidence.artifacts.refs, [
      {
        id: 'expected-source-1',
        root: 'repository',
        path: 'docs/spec.md',
        sha256: createHash('sha256').update('spec').digest('hex'),
      },
    ]);
    assert.match(evidence.gaps.items[0], /basis in the mapping is not recorded/);
    assert.deepEqual(evidence.gaps.items.slice(1), [
      'AC-1: NOT_RUN. mapped tests: login > ok; glob api > *',
      'AC-2: NOT_RUN. no test is mapped',
      'AC-3: NOT_RUN. mapped tests: x',
    ]);
  });

  test('a mapping of 100 ACs keeps every result and says how many gap items were omitted', () => {
    const mapping = Object.fromEntries(
      Array.from({ length: 100 }, (_, index) => [`AC-${index + 1}`, ['x']])
    );
    const { evidence } = buildQaEvidenceSkeleton({
      repository: REPOSITORY,
      subjectRevision: REVISION,
      mapping,
    });
    assertAccepted(evidence);
    assert.equal(evidence.verification.length, 100);
    assert.equal(evidence.gaps.items.length, JUNIT_LIMITS.gapItems);
    assert.equal(evidence.gaps.items.at(-1), '2 more gap items were omitted');
    assert.doesNotMatch(evidence.gaps.items[0], /basis in the mapping/);
  });

  test('an invalid mapping or an unreadable source is rejected', () => {
    const codeFor = (mapping) =>
      buildQaEvidenceSkeleton({
        repository: REPOSITORY,
        subjectRevision: REVISION,
        mapping,
        readSource: () => {
          throw new Error('missing');
        },
      }).errors[0].code;
    assert.equal(codeFor({}), 'JUNIT_MAPPING_INVALID');
    assert.equal(codeFor(null), 'JUNIT_MAPPING_INVALID');
    const expected = { value: 'v', source: 'sourced', sourcePath: 'spec.md' };
    assert.equal(codeFor({ 'AC-1': { tests: [], expected } }), 'JUNIT_SOURCE_UNREADABLE');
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

  test('zero hits warn once without leaking unmapped names to stderr or stdout by default', () => {
    const path = join(dir, 'miss.json');
    writeFileSync(path, JSON.stringify({ 'AC-1': ['test > absent'], 'AC-2': ['absent'] }));
    const args = ['--map', path, '--junit', junitPath, '--artifact-path', 'junit.xml', ...target];
    const plain = run(args);
    assert.equal(plain.code, 0);
    assert.match(plain.stderr, /No mapped entry matched/);
    assert.equal(plain.stderr.trim().split('\n').length, 1);
    assert.doesNotMatch(plain.stdout + plain.stderr, /accepts valid password/);
    const verbose = run([...args, '--show-match-examples']);
    assert.equal(verbose.code, 0);
    assert.equal(verbose.stderr, plain.stderr);
    const evidence = JSON.parse(verbose.stdout);
    assert.deepEqual(evidence.verification, JSON.parse(plain.stdout).verification);
    assert.ok(evidence.verification.every((v) => v.status === 'NOT_RUN'));
    assert.equal(
      evidence.gaps.items.filter((v) => v.includes('login > accepts valid password')).length,
      1
    );
    assert.equal(run(['--skeleton', ...target, '--ac', 'AC-1', '--show-match-examples']).code, 2);
  });

  test('partial hits and empty mappings do not trigger an all-miss warning', () => {
    const path = join(dir, 'partial.json');
    for (const entries of [[], ['accepts valid password', 'missing']]) {
      writeFileSync(path, JSON.stringify({ 'AC-1': entries }));
      const result = run([
        '--map',
        path,
        '--junit',
        junitPath,
        '--artifact-path',
        'junit.xml',
        '--show-match-examples',
        ...target,
      ]);
      assert.equal(result.code, 0);
      assert.equal(result.stderr, '');
      assert.equal(JSON.parse(result.stdout).verification[0].status, 'NOT_RUN');
      assert.doesNotMatch(result.stdout, /JUnit examples/);
    }
  });

  test('truncating a JUnit example keeps surrogate pairs intact within the limit', () => {
    for (const length of [87, 88, 89]) {
      const prefix = 'x'.repeat(length);
      const xml = '<testsuite name="s"><testcase name="' + prefix + '😀yyyyyyy"/></testsuite>';
      const { evidence } = convert(xml, { 'AC-1': ['miss'] }, { showMatchExamples: true });
      const hint = evidence.gaps.items.find((item) => item.startsWith('JUnit examples'));
      const [example] = JSON.parse(hint.slice(hint.indexOf('[')));
      assert.equal(example, 's > ' + prefix + (length === 87 ? '😀' : '') + '...');
      assert.ok(example.length <= 96);
    }
  });

  test('examples are bounded and scoped to a complete miss on at least one AC', () => {
    const xml =
      '<testsuite name="s">' +
      ['a', 'b', 'c', 'hidden'].map((name) => '<testcase name="' + name + '"/>').join('') +
      '</testsuite>';
    const result = convert(
      xml,
      { 'AC-1': ['a'], 'AC-2': ['missing'] },
      { showMatchExamples: true }
    );
    const hint = result.evidence.gaps.items.find((item) => item.startsWith('JUnit examples'));
    assert.match(hint, /s > a/);
    assert.match(hint, /s > c/);
    assert.doesNotMatch(hint, /hidden/);
    assert.equal(result.evidence.verification[0].status, 'PASS');
  });

  test('report runner and OS are independently supplied without manufacturing attempts', () => {
    const args = [
      '--map',
      mapPath,
      '--junit',
      junitPath,
      '--artifact-path',
      'junit.xml',
      ...target,
    ];
    const baseline = JSON.parse(run(args).stdout);
    for (const options of [
      [],
      ['--runner', 'unittest'],
      ['--os', 'windows'],
      ['--runner', 'unittest', '--os', 'windows'],
    ]) {
      const result = run([...args, ...options]);
      assert.equal(result.code, 0);
      const evidence = JSON.parse(result.stdout);
      assert.deepEqual(
        evidence.execution,
        options.includes('--runner') ? { runner: 'unittest' } : undefined
      );
      assert.deepEqual(
        evidence.environment,
        options.includes('--os') ? { os: 'windows' } : undefined
      );
      assert.equal(
        evidence.gaps.items[0].includes('execution.runner'),
        !options.includes('--runner')
      );
      assert.equal(evidence.gaps.items[0].includes('environment.os'), !options.includes('--os'));
      assert.deepEqual(evidence.verification, baseline.verification);
      assert.equal(evidence.verification[0].attempts, undefined);
      assertAccepted(evidence);
    }
  });

  test('runner and OS reject invalid values and skeleton input', () => {
    for (const key of ['runner', 'os']) {
      const option = '--' + key;
      for (const value of ['', '  ', 'x'.repeat(129)]) {
        const result = run(['--map', mapPath, ...target, option, value]);
        assert.equal(result.code, 2);
        assert.equal(result.stdout, '');
        assert.equal(convert(MIXED, { 'AC-1': ['returns 200'] }, { [key]: value }).ok, false);
      }
      assert.equal(run(['--skeleton', ...target, '--ac', 'AC-1', option, 'external']).code, 2);
      assert.equal(
        convert(MIXED, { 'AC-1': ['returns 200'] }, { [key]: 'x'.repeat(128) }).ok,
        true
      );
    }
  });

  test('reported environment removes only the corresponding audit reasons', async () => {
    const mapping = { 'AC-1': ['returns 200'] };
    const reasons = async (options) => {
      const { evidence } = convert(MIXED, mapping, options);
      const audit = await auditQaEvidence({
        evidence: JSON.stringify(evidence),
        population: null,
        observed: { head: REVISION, dirty: false },
      });
      assert.equal(audit.criteria[0].verified, false);
      return audit.criteria[0].reasonCodes;
    };
    const before = await reasons({});
    const afterCodes = await reasons({ runner: 'external', os: 'other' });
    assert.ok(before.includes('QA_EXECUTION_RUNNER_MISSING'));
    assert.ok(before.includes('QA_ENVIRONMENT_INCOMPLETE'));
    assert.deepEqual(
      afterCodes,
      before.filter(
        (code) => !['QA_EXECUTION_RUNNER_MISSING', 'QA_ENVIRONMENT_INCOMPLETE'].includes(code)
      )
    );
    assert.ok(afterCodes.includes('QA_AC_POPULATION_UNKNOWN'));
    assert.ok(afterCodes.includes('QA_INDEPENDENCE_UNKNOWN'));
  });
  test('--skeleton writes the skeleton to stdout', () => {
    const { code, stdout } = run(['--skeleton', ...target, '--ac', 'AC-1', '--ac', 'AC-2']);
    assert.equal(code, 0);
    assert.equal(JSON.parse(stdout).verification.length, 2);
  });

  test('--skeleton --map lists the mapped ACs as NOT_RUN without a JUnit report', () => {
    const { code, stdout, stderr } = run(['--skeleton', '--map', mapPath, ...target]);
    assert.equal(code, 0);
    assert.equal(stderr, '');
    const evidence = JSON.parse(stdout);
    assertAccepted(evidence);
    assert.deepEqual(evidence.verification, [{ acId: 'AC-1', status: 'NOT_RUN' }]);
    assert.equal(
      evidence.gaps.items[1],
      'AC-1: NOT_RUN. mapped tests: login > accepts valid password'
    );
    assert.equal(run(['--skeleton', '--map', join(dir, 'absent.json'), ...target]).code, 1);

    const withSource = join(dir, 'map-skeleton-source.json');
    const expected = { value: 'ok', source: 'sourced', sourcePath: 'package.json' };
    writeFileSync(withSource, JSON.stringify({ 'AC-1': { tests: ['x'], expected } }));
    const sourced = run(['--skeleton', '--map', withSource, ...target]);
    assert.equal(sourced.code, 0);
    const sha256 = createHash('sha256').update(readFileSync('package.json')).digest('hex');
    assert.equal(JSON.parse(sourced.stdout).artifacts.refs[0].sha256, sha256);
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

  test('expected.sourcePath is read and its sha256 written', () => {
    const map = join(dir, 'map-source-ok.json');
    const sourcePath = 'package.json';
    const expected = { value: 'ok', source: 'sourced', sourcePath };
    writeFileSync(map, JSON.stringify({ 'AC-1': { tests: ['x'], expected } }));
    const { code, stdout } = run([
      ...['--map', map, '--junit', junitPath, '--artifact-path', 'junit.xml'],
      ...target,
    ]);
    assert.equal(code, 0);
    const sha256 = createHash('sha256').update(readFileSync(sourcePath)).digest('hex');
    assert.equal(JSON.parse(stdout).artifacts.refs[1].sha256, sha256);
  });

  test('an expected.sourcePath that cannot be read exits 1', () => {
    const map = join(dir, 'map-source.json');
    const expected = { value: 'ok', source: 'sourced', sourcePath: 'no-such-spec.md' };
    writeFileSync(map, JSON.stringify({ 'AC-1': { tests: ['x'], expected } }));
    const { code, stderr } = run([
      ...['--map', map, '--junit', junitPath, '--artifact-path', 'junit.xml'],
      ...target,
    ]);
    assert.equal(code, 1);
    assert.match(stderr, /^JUNIT_SOURCE_UNREADABLE: .*no-such-spec\.md/);
  });

  test('--started-at gives attempts to a node:test report, which has no timestamp', () => {
    const base = [
      '--map',
      mapPath,
      '--junit',
      junitPath,
      '--artifact-path',
      'junit.xml',
      ...target,
    ];
    const without = JSON.parse(run(base).stdout);
    assert.equal(without.verification[0].attempts, undefined);
    assert.ok(without.gaps.items.some((item) => item.includes('--started-at')));

    const { code, stdout } = run([...base, '--started-at', '2026-12-09T01:02:03.456Z']);
    assert.equal(code, 0);
    const evidence = JSON.parse(stdout);
    assert.equal(evidence.verification[0].attempts[0].startedAt, '2026-12-09T01:02:03.456Z');
    assertAccepted(evidence);
  });

  test('an invalid --started-at is a usage error', () => {
    const base = [
      '--map',
      mapPath,
      '--junit',
      junitPath,
      '--artifact-path',
      'junit.xml',
      ...target,
    ];
    for (const value of [
      '2026-12-09T01:02:03',
      '2026-02-29T01:00:00+09:00',
      '2026-01-31T24:00:00Z',
      'yesterday',
      '',
    ]) {
      const { code, stderr, stdout } = run([...base, '--started-at', value]);
      assert.equal(stdout, '');
      assert.equal(code, 2, value);
      assert.match(stderr, /--started-at must be RFC 3339/);
    }
  });

  test('--command and --exit-code fill the attempts; a negative code needs the = form', () => {
    const base = [
      '--map',
      mapPath,
      '--junit',
      junitPath,
      '--artifact-path',
      'junit.xml',
      ...target,
      '--started-at',
      '2026-12-09T01:02:03Z',
    ];
    const { code, stdout } = run([...base, '--command', 'npm test', '--exit-code', '0']);
    assert.equal(code, 0);
    const evidence = JSON.parse(stdout);
    const [attempt] = evidence.verification[0].attempts;
    assert.equal(attempt.command, 'npm test');
    assert.equal(attempt.exitCode, 0);
    assertAccepted(evidence);

    const negative = run([...base, '--exit-code=-1073741819']);
    assert.equal(negative.code, 0, negative.stderr);
    assert.equal(JSON.parse(negative.stdout).verification[0].attempts[0].exitCode, -1073741819);
  });

  test('an invalid --command or --exit-code is a usage error', () => {
    const base = [
      '--map',
      mapPath,
      '--junit',
      junitPath,
      '--artifact-path',
      'junit.xml',
      ...target,
    ];
    for (const value of ['1.0', ' 1', '0x1', '', 'one', '1e3', '4294967296', '-2147483649']) {
      const { code, stderr } = run([...base, `--exit-code=${value}`]);
      assert.equal(code, 2, value);
      assert.match(stderr, /--exit-code must be a decimal integer/);
    }
    for (const value of ['', '   ', 'x'.repeat(JUNIT_LIMITS.commandLength + 1)]) {
      const { code, stderr } = run([...base, '--command', value]);
      assert.equal(code, 2, value.slice(0, 20));
      assert.match(stderr, /--command must be a non-blank string/);
    }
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

  test('a directory as input is refused as not a regular file', () => {
    const directory = join(dir, 'a-directory');
    mkdirSync(directory);
    const asJunit = run(['--map', mapPath, '--junit', directory, ...target]);
    assert.equal(asJunit.code, 1);
    assert.match(asJunit.stderr, /is not a regular file/);
    const asMap = run(['--map', directory, '--junit', junitPath, ...target]);
    assert.equal(asMap.code, 1);
    assert.match(asMap.stderr, /is not a regular file/);
  });

  test(
    'a FIFO as input is refused without blocking',
    { skip: process.platform === 'win32' && 'mkfifo is not available' },
    () => {
      const fifo = join(dir, 'junit.fifo');
      execFileSync('mkfifo', [fifo]);
      const { code, stderr } = run(['--map', mapPath, '--junit', fifo, ...target]);
      assert.equal(code, 1);
      assert.match(stderr, /is not a regular file/);
    }
  );

  test('a map file over its size limit exits 1; at the limit it is read', () => {
    const body = JSON.stringify({ 'AC-1': ['login > accepts valid password'] });
    const atLimit = join(dir, 'map-at-limit.json');
    const overLimit = join(dir, 'map-over-limit.json');
    writeFileSync(atLimit, body + ' '.repeat(JUNIT_LIMITS.mappingBytes - body.length));
    writeFileSync(overLimit, body + ' '.repeat(JUNIT_LIMITS.mappingBytes - body.length + 1));
    const base = ['--junit', junitPath, '--artifact-path', 'junit.xml', ...target];
    assert.equal(run(['--map', atLimit, ...base]).code, 0);
    const over = run(['--map', overLimit, ...base]);
    assert.equal(over.code, 1);
    assert.match(over.stderr, /is larger than/);
  });

  const usage = {
    'no mode': [...target],
    '--skeleton with --map and --ac': ['--skeleton', '--map', mapPath, ...target, '--ac', 'AC-1'],
    '--skeleton --ac with an empty --map': ['--skeleton', '--map', '', ...target, '--ac', 'AC-1'],
    '--skeleton --map with --junit': [
      '--skeleton',
      '--map',
      mapPath,
      ...target,
      '--junit',
      junitPath,
    ],
    'no revision': ['--skeleton', '--repository', REPOSITORY, '--ac', 'AC-1'],
    'unknown option': ['--skeleton', ...target, '--ac', 'AC-1', '--bogus'],
    '--junit given twice': [
      '--map',
      mapPath,
      ...target,
      '--junit',
      'missing.xml',
      '--junit',
      junitPath,
    ],
    '--map with --ac': ['--map', mapPath, '--junit', junitPath, ...target, '--ac', 'AC-1'],
    '--skeleton with --junit': ['--skeleton', ...target, '--ac', 'AC-1', '--junit', junitPath],
    '--skeleton with --artifact-root': [
      '--skeleton',
      ...target,
      '--ac',
      'AC-1',
      '--artifact-root',
      'repository',
    ],
    '--skeleton with --artifact-path': [
      '--skeleton',
      ...target,
      '--ac',
      'AC-1',
      '--artifact-path',
      'junit.xml',
    ],
    '--skeleton with --started-at': [
      '--skeleton',
      ...target,
      '--ac',
      'AC-1',
      '--started-at',
      '2026-12-09T01:02:03Z',
    ],
    '--skeleton with --command': ['--skeleton', ...target, '--ac', 'AC-1', '--command', 'npm test'],
    '--skeleton with --exit-code': ['--skeleton', ...target, '--ac', 'AC-1', '--exit-code', '0'],
  };
  for (const [name, argv] of Object.entries(usage)) {
    test(`usage error: ${name} exits 2`, () => {
      assert.equal(run(argv).code, 2);
    });
  }
});
