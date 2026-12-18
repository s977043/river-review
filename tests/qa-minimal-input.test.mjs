// #3078 / #3083: distinguish converter observations from host-only evidence.
// All run metadata and the specification below are synthetic; no actual QA is attested.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { release } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, describe, test } from 'node:test';

import {
  auditQaEvidence,
  checkQaEvidence,
  determineAcPopulation,
  judgeQaEvidence,
} from '../src/lib/qa-evidence.mjs';
import { convertJunitToQaEvidence, parseJunitXml } from '../src/lib/qa-evidence-junit.mjs';

const ROOT = fileURLToPath(new URL('./fixtures/qa-minimal-input/', import.meta.url));
const xml = readFileSync(join(ROOT, 'junit.xml'), 'utf8');
const readJson = (name) => JSON.parse(readFileSync(join(ROOT, name), 'utf8'));
const map = readJson('map.json');
const wrongMap = readJson('map-classname.json');
const run = readJson('run-metadata.json');
const revision = 'a'.repeat(40); // synthetic host observation, not the repository main SHA
const observed = { head: revision, dirty: false };
const hostOnly = ['QA_AC_POPULATION_UNKNOWN', 'QA_INDEPENDENCE_UNKNOWN'];
const canRead = process.platform === 'darwin' && Number.parseInt(release(), 10) >= 20;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

function convert(mapping = map, junit = xml, extra = {}) {
  const converted = convertJunitToQaEvidence({
    junit,
    mapping,
    repository: 'example/synthetic-qa',
    subjectRevision: revision,
    artifact: { root: 'repository', path: 'junit.xml' },
    command: run.command,
    exitCode: run.exitCode,
    ...extra,
  });
  assert.equal(converted.ok, true, JSON.stringify(converted.errors));
  return converted.evidence;
}

function enrich(evidence, specBytes = readFileSync(join(ROOT, 'spec.txt'))) {
  const result = structuredClone(evidence);
  result.target.acceptanceCriteria[0].expected = {
    value: 'a valid token returns HTTP 200',
    source: 'sourced',
    sourceRef: 'spec',
  };
  result.artifacts.refs.push({
    id: 'spec',
    root: 'repository',
    path: 'spec.txt',
    sha256: sha(specBytes),
  });
  result.execution = { runner: run.runner };
  result.environment = { os: run.os };
  result.verification[0].basis = run.basis;
  // A separate synthetic assertion manifest, never a count inferred from testcase count.
  result.verification[0].attempts[0].assertions = run.assertions;
  result.gaps.items[0] =
    'Synthetic example: supplied fields from synthetic run metadata; not evidence of an actual QA run.';
  return result;
}

const results = {};
function checkAudit(name, evidence, audit, expectedCodes, expectedRecords) {
  assert.equal(audit.accepted, true);
  assert.equal(audit.populationDetermined, false);
  assert.equal(audit.projection, null);
  assert.equal(audit.criteria[0].verified, false);
  assert.equal(audit.criteria[0].status, evidence.verification[0].status);
  assert.deepEqual(audit.criteria[0].reasonCodes, expectedCodes);
  assert.deepEqual(audit.criteria[0].records, expectedRecords);
  results[name] = { evidence, audit };
}

async function audit(evidence) {
  return auditQaEvidence({
    evidence: JSON.stringify(evidence),
    population: null,
    observed,
    roots: { repository: ROOT },
  });
}

describe('QA minimal input fixtures', () => {
  test('exact testcase name, nested testsuite path, glob and inherited zoned timestamp', () => {
    const parsed = parseJunitXml(xml);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.testcases[0].fullName, 'api > auth > returns 200');
    for (const entry of ['returns 200', 'api > auth > returns 200', { glob: 'api > auth > *' }]) {
      const evidence = convert({ 'AC-1': [entry] });
      assert.equal(evidence.verification[0].status, 'PASS');
      assert.equal(evidence.verification[0].attempts[0].startedAt, '2026-12-18T10:00:00+09:00');
      assert.equal(evidence.verification[0].attempts[0].command, run.command);
      assert.equal(evidence.verification[0].attempts[0].exitCode, 0);
      assert.deepEqual(evidence.verification[0].attempts[0].assertions, { total: 0, passed: 0 });
      assert.equal(evidence.artifacts.refs[0].sha256, sha(Buffer.from(xml)));
      assert.equal(evidence.execution, undefined);
      assert.equal(evidence.environment, undefined);
    }
    assert.equal(
      convert(map, xml, { startedAt: run.startedAt }).verification[0].attempts[0].startedAt,
      '2026-12-18T10:00:00+09:00'
    );
    const invalidInner = xml.replace(
      '<testsuite name="auth">',
      '<testsuite name="auth" timestamp="2026-12-18T10:05:00">'
    );
    const validInner = invalidInner.replace('T10:05:00"', 'T10:05:00+09:00"');
    assert.equal(
      convert(map, invalidInner, { startedAt: run.startedAt }).verification[0].attempts[0]
        .startedAt,
      '2026-12-18T10:00:00+09:00'
    );
    assert.equal(
      convert(map, validInner, { startedAt: run.startedAt }).verification[0].attempts[0].startedAt,
      '2026-12-18T10:05:00+09:00'
    );
  });

  test('guide examples agree with the audited synthetic fixture in both languages', () => {
    // Code fences document canonical LF bytes even in a CRLF checkout. Production
    // audit tests still hash the actual bytes without normalization.
    const lf = (text) => text.replace(/\r\n/g, '\n');
    const canonicalXml = lf(xml);
    const canonicalSpec = lf(readFileSync(join(ROOT, 'spec.txt'), 'utf8'));
    const expected = enrich(convert(map, canonicalXml), canonicalSpec);
    for (const name of ['qa-evidence.md', 'qa-evidence.en.md']) {
      const doc = lf(
        readFileSync(new URL('../pages/guides/plugin/' + name, import.meta.url), 'utf8')
      );
      const blocks = [...doc.matchAll(/^```(xml|json|text)\n([\s\S]*?)^```$/gm)];
      assert.ok(blocks.length > 0, name);
      assert.equal(blocks.find((block) => block[1] === 'xml')[2], canonicalXml, name);
      assert.ok(
        blocks.some((block) => block[1] === 'text' && block[2] === canonicalSpec),
        name
      );
      const examples = blocks
        .filter((block) => block[1] === 'json')
        .map((block) => JSON.parse(block[2]));
      assert.deepEqual(
        examples.find((example) => Object.hasOwn(example, 'AC-1')),
        map,
        name
      );
      assert.deepEqual(
        examples.find((example) => example.execution?.runner === run.runner),
        expected,
        name
      );
    }
  });

  test('correct mapping: converter output remains unverified', async () => {
    const evidence = convert();
    checkAudit(
      'correct-raw',
      evidence,
      await audit(evidence),
      [
        hostOnly[0],
        'QA_VERIFICATION_BASIS_MISSING',
        'QA_VERIFICATION_ASSERTIONS_MISSING',
        ...(!canRead ? ['QA_ARTIFACT_UNRESOLVED'] : []),
        'QA_TARGET_EXPECTED_SOURCE_MISSING',
        'QA_EXECUTION_RUNNER_MISSING',
        'QA_ENVIRONMENT_INCOMPLETE',
        'QA_TARGET_EXPECTED_MISSING',
        hostOnly[1],
      ],
      ['QA_CONTROL_MISSING']
    );
  });

  test('classname and partial unmatched mapping cannot become PASS', async () => {
    for (const [name, mapping] of [
      ['classname-mismatch', wrongMap],
      ['partial-mismatch', { 'AC-1': ['returns 200', 'missing test'] }],
    ]) {
      const evidence = convert(mapping);
      assert.equal(evidence.verification[0].status, 'NOT_RUN');
      assert.equal(evidence.verification[0].attempts, undefined);
      assert.match(evidence.gaps.items.join('\n'), /not in the JUnit report/);
      checkAudit(
        name,
        evidence,
        await audit(evidence),
        [
          hostOnly[0],
          'QA_VERIFICATION_NOT_PASS',
          'QA_VERIFICATION_BASIS_MISSING',
          'QA_TARGET_EXPECTED_SOURCE_MISSING',
          'QA_EXECUTION_RUNNER_MISSING',
          'QA_ENVIRONMENT_INCOMPLETE',
          'QA_TARGET_EXPECTED_MISSING',
          hostOnly[1],
        ],
        ['QA_VERIFICATION_REASON_MISSING', 'QA_CONTROL_MISSING']
      );
    }
  });

  test('missing and zone-less timestamps leave attempts out; actual fallback restores fields', async () => {
    const variants = [
      ['timestamp-missing', 'junit-missing-timestamp.xml'],
      ['timestamp-no-zone', 'junit-no-zone.xml'],
    ];
    for (const [name, path] of variants) {
      const junit = readFileSync(join(ROOT, path), 'utf8');
      const artifact = { root: 'repository', path };
      const evidence = convert(map, junit, { artifact });
      assert.equal(evidence.verification[0].status, 'PASS');
      assert.equal(evidence.verification[0].attempts, undefined);
      assert.match(evidence.gaps.items[0], /Missing startedAt/);
      assert.match(evidence.gaps.items[0], /not recorded/);
      checkAudit(
        name,
        evidence,
        await audit(evidence),
        [
          hostOnly[0],
          'QA_VERIFICATION_BASIS_MISSING',
          'QA_VERIFICATION_ATTEMPTS_EMPTY',
          'QA_TARGET_EXPECTED_SOURCE_MISSING',
          'QA_EXECUTION_RUNNER_MISSING',
          'QA_ENVIRONMENT_INCOMPLETE',
          'QA_TARGET_EXPECTED_MISSING',
          hostOnly[1],
        ],
        ['QA_CONTROL_MISSING']
      );
      const fallback = convert(map, junit, { artifact, startedAt: run.startedAt });
      assert.equal(fallback.verification[0].attempts[0].startedAt, run.startedAt);
      assert.equal(fallback.verification[0].attempts[0].command, run.command);
      assert.equal(fallback.verification[0].attempts[0].exitCode, 0);
      checkAudit(
        name + '-fallback',
        fallback,
        await audit(fallback),
        [
          hostOnly[0],
          'QA_VERIFICATION_BASIS_MISSING',
          'QA_VERIFICATION_ASSERTIONS_MISSING',
          ...(!canRead ? ['QA_ARTIFACT_UNRESOLVED'] : []),
          'QA_TARGET_EXPECTED_SOURCE_MISSING',
          'QA_EXECUTION_RUNNER_MISSING',
          'QA_ENVIRONMENT_INCOMPLETE',
          'QA_TARGET_EXPECTED_MISSING',
          hostOnly[1],
        ],
        ['QA_CONTROL_MISSING']
      );
    }
  });

  test('command and exit code remain missing when not supplied', async () => {
    const evidence = convert(map, xml, { command: undefined, exitCode: undefined });
    assert.equal(evidence.verification[0].attempts[0].command, undefined);
    assert.equal(evidence.verification[0].attempts[0].exitCode, null);
    checkAudit(
      'no-command-or-exit',
      evidence,
      await audit(evidence),
      [
        hostOnly[0],
        'QA_VERIFICATION_BASIS_MISSING',
        'QA_VERIFICATION_ASSERTIONS_MISSING',
        ...(!canRead ? ['QA_ARTIFACT_UNRESOLVED'] : []),
        'QA_EXECUTION_COMMAND_MISSING',
        'QA_EXECUTION_EXIT_CODE_UNKNOWN',
        'QA_TARGET_EXPECTED_SOURCE_MISSING',
        'QA_EXECUTION_RUNNER_MISSING',
        'QA_ENVIRONMENT_INCOMPLETE',
        'QA_TARGET_EXPECTED_MISSING',
        hostOnly[1],
      ],
      ['QA_CONTROL_MISSING']
    );
  });

  test('external runner and OS are explicit, never inferred from converter host', async () => {
    const evidence = enrich(convert());
    assert.deepEqual(evidence.execution, { runner: 'unittest' });
    assert.deepEqual(evidence.environment, { os: 'windows' });
    assert.doesNotMatch(evidence.gaps.items.join('\n'), /left unfilled/);
    assert.match(evidence.gaps.items.join('\n'), /AC-1 matched 1 testcases/);
    checkAudit(
      'explicit-metadata-production',
      evidence,
      await audit(evidence),
      [
        hostOnly[0],
        ...(!canRead ? ['QA_ARTIFACT_UNRESOLVED'] : []),
        canRead ? 'QA_TARGET_EXPECTED_SOURCE_UNTRUSTED' : 'QA_TARGET_EXPECTED_SOURCE_UNRESOLVED',
        hostOnly[1],
      ],
      ['QA_CONTROL_MISSING']
    );
    const other = structuredClone(evidence);
    other.execution.runner = 'another-runner';
    other.environment.os = 'another-os';
    const otherAudit = await audit(other);
    // Presence is checked, not authenticity or equality to the audit host.
    checkAudit(
      'other-reported-environment',
      other,
      otherAudit,
      results['explicit-metadata-production'].audit.criteria[0].reasonCodes,
      ['QA_CONTROL_MISSING']
    );
  });

  test('isolated judge: resolved artifact is not trusted provenance', () => {
    const evidence = enrich(convert());
    const population = determineAcPopulation(null);
    const checked = checkQaEvidence(JSON.stringify(evidence), { population });
    assert.equal(checked.accepted, true);
    // Unit-only injection from known fixture bytes, NOT an actual host artifact resolution.
    const artifactResolutions = new Map(
      evidence.artifacts.refs.map((ref) => [
        ref.id,
        { state: 'ok', sha256: sha(readFileSync(join(ROOT, ref.path))) },
      ])
    );
    const input = { checked, population, observed, artifactResolutions };
    const noTrust = judgeQaEvidence(input);
    checkAudit(
      'resolved-only-unit',
      evidence,
      noTrust,
      [hostOnly[0], 'QA_TARGET_EXPECTED_SOURCE_UNTRUSTED', hostOnly[1]],
      ['QA_CONTROL_MISSING']
    );
    // Hypothetical trusted provenance, explicitly NOT a production capability.
    const trusted = judgeQaEvidence({ ...input, trustedSourceIds: ['spec'] });
    checkAudit('trusted-source-unit-only', evidence, trusted, hostOnly, ['QA_CONTROL_MISSING']);
  });

  // Optional observation export; not counted as an assertion test.
  after(() => {
    if (process.env.RR_QA_RESULTS) {
      writeFileSync(
        process.env.RR_QA_RESULTS,
        JSON.stringify(
          {
            synthetic: true,
            runtime: { node: process.version, platform: process.platform, release: release() },
            results,
          },
          null,
          2
        ) + '\n',
        { flag: 'wx' }
      );
    }
  });
});
