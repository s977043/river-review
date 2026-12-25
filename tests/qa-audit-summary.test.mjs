// The stderr summary after `QA evidence audit (...) written:`: the reason codes the audit found and
// one next step per code. The summary is printed only; the exit code, stdout and the audit file
// stay as they were.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';

import {
  QA_AUDIT_NEXT_STEPS,
  formatQaAuditSummary,
  qaAuditNextStep,
} from '../src/lib/qa-audit-summary.mjs';
import { printQaAuditSummary } from '../src/cli/commands/run.mjs';
import { classifyQaAudit, serializeQaArtifact } from '../src/lib/qa-completion.mjs';
import { QA_REASON_CODES, auditQaEvidence, evaluateQaEvidence } from '../src/lib/qa-evidence.mjs';
import { runCliAsSubprocess } from './helpers/cli.mjs';
import { cleanupTempDirAsync, createTempDir } from './helpers/temp-dir.mjs';
import { createRepoWithSilentCatchChange, runGit } from './helpers/temp-repo.mjs';

const BASE = JSON.parse(
  readFileSync(new URL('./fixtures/qa-evidence/base.json', import.meta.url), 'utf8')
);

const CONTRACT_CODES = [
  ...readFileSync(
    new URL('../docs/development/qa-evidence-contract.md', import.meta.url),
    'utf8'
  ).matchAll(/^\| `(QA_[A-Z_]+)`\s*\|/gm),
].map((match) => match[1]);

function scratch(t) {
  const dir = createTempDir({ prefix: 'river-qa-summary-' });
  t.after(() => cleanupTempDirAsync(dir));
  return dir;
}

async function git(args, cwd) {
  return (await runGit(args, cwd)).stdout.trim();
}

// AC-1 passes only after a failed attempt (flaky); AC-2 is a SKIP.
function problemEvidence(head) {
  const evidence = structuredClone(BASE.evidence);
  evidence.target.subjectRevision = head;
  evidence.target.acceptanceCriteria.push({
    id: 'AC-2',
    expected: { value: 'returns 404', source: 'sourced', sourceRef: 'spec-ac-1' },
  });
  const [first] = evidence.verification;
  delete first.controls;
  first.attempts.unshift({
    ...first.attempts[0],
    startedAt: '2026-11-19T00:00:00Z',
    status: 'FAIL',
    logRef: 'log-fail',
    exitCode: 1,
  });
  evidence.verification.push({
    acId: 'AC-2',
    status: 'SKIP',
    basis: 'verified',
    attempts: [],
    notRunReason: 'environment-unavailable',
  });
  return evidence;
}

function linesAfter(stderr, marker) {
  const lines = stderr.split('\n');
  const at = lines.findIndex((line) => line.startsWith(marker));
  assert.ok(at >= 0, stderr);
  return lines.slice(at + 1);
}

describe('river run --qa-audit-output stderr summary', () => {
  test('prints the codes and next steps after the written line, leaving code, stdout and audit bytes', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const head = await git(['rev-parse', 'HEAD'], dir);
    const repoRoot = await git(['rev-parse', '--show-toplevel'], dir);
    const evidencePath = join(work, 'evidence.json');
    const auditPath = join(work, 'audit.json');
    writeFileSync(evidencePath, JSON.stringify(problemEvidence(head)));

    const common = ['run', '.', '--dry-run', '--output', 'json'];
    const plain = await runCliAsSubprocess(common, { cwd: dir });
    const run = await runCliAsSubprocess(
      [...common, '--qa-evidence', evidencePath, '--qa-audit-output', auditPath],
      { cwd: dir }
    );
    assert.equal(run.code, plain.code, run.stderr);
    assert.deepEqual(JSON.parse(run.stdout), JSON.parse(plain.stdout));

    const direct = await auditQaEvidence({
      evidence: readFileSync(evidencePath),
      population: null,
      observed: { head, dirty: true, changedFiles: ['src/app.js'] },
      roots: { repository: repoRoot },
    });
    assert.equal(readFileSync(auditPath, 'utf8'), serializeQaArtifact(direct).content);

    // The production audit always holds the two codes only the host can clear (§4.1, §9).
    for (const criterion of direct.criteria) {
      assert.ok(criterion.reasonCodes.includes('QA_AC_POPULATION_UNKNOWN'));
      assert.ok(criterion.reasonCodes.includes('QA_INDEPENDENCE_UNKNOWN'));
    }
    const summary = formatQaAuditSummary(direct);
    assert.ok(summary.length > 0);
    assert.deepEqual(
      linesAfter(run.stderr, 'QA evidence audit (accepted) written:').slice(0, summary.length),
      summary
    );
    assert.ok(summary.includes('  QA_VERIFICATION_FLAKY [uncount]: 1 AC (AC-1)'), summary);
    assert.ok(summary.includes('  QA_VERIFICATION_NOT_PASS [uncount]: 1 AC (AC-2)'), summary);
    assert.ok(
      summary.includes(`  QA_VERIFICATION_FLAKY: ${QA_AUDIT_NEXT_STEPS.QA_VERIFICATION_FLAKY}`),
      summary
    );
  });

  test('rejected evidence lists the reject codes with violation counts and the generic step', async (t) => {
    const { dir, cleanup } = await createRepoWithSilentCatchChange();
    t.after(cleanup);
    const work = scratch(t);
    const evidencePath = join(work, 'evidence.json');
    writeFileSync(evidencePath, '{ not json');

    const run = await runCliAsSubprocess(
      [
        'run',
        '.',
        '--dry-run',
        '--output',
        'json',
        '--qa-evidence',
        evidencePath,
        '--qa-audit-output',
        join(work, 'audit.json'),
      ],
      { cwd: dir }
    );
    assert.equal(run.code, 0, run.stderr);
    assert.doesNotMatch(run.stderr, /Reported ACs:|Host limits:/);
    assert.deepEqual(linesAfter(run.stderr, 'QA evidence audit (rejected) written:').slice(0, 4), [
      'QA evidence audit findings (top 1 of 1 reason codes):',
      '  QA_EVIDENCE_MALFORMED [reject]: 1 violation',
      'QA evidence audit next steps:',
      `  QA_EVIDENCE_MALFORMED: ${qaAuditNextStep('QA_EVIDENCE_MALFORMED')}`,
    ]);
  });
});

describe('printQaAuditSummary', () => {
  function captureStderr(fn) {
    const lines = [];
    const original = console.error;
    console.error = (...args) => lines.push(args.join(' '));
    try {
      fn();
    } finally {
      console.error = original;
    }
    return lines;
  }

  test('a formatter that throws prints one warning instead of the summary', () => {
    const lines = captureStderr(() =>
      printQaAuditSummary({ accepted: true }, () => {
        throw new Error('boom');
      })
    );
    assert.deepEqual(lines, ['Warning: cannot summarize the QA evidence audit: boom']);
  });

  test('an audit the formatter cannot read (criteria: [null]) does not throw', () => {
    const lines = captureStderr(() => printQaAuditSummary({ accepted: true, criteria: [null] }));
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^Warning: cannot summarize the QA evidence audit: /);
  });

  test('a readable audit prints the formatter lines', () => {
    const audit = {
      accepted: true,
      criteria: [
        { acId: 'AC-1', reasonCodes: ['QA_VERIFICATION_FLAKY'], records: [], subcases: [] },
      ],
    };
    assert.deepEqual(
      captureStderr(() => printQaAuditSummary(audit)),
      formatQaAuditSummary(audit)
    );
  });
});

describe('formatQaAuditSummary', () => {
  test('an accepted audit without findings reports only counts', () => {
    const audit = {
      accepted: true,
      globalReasonCodes: [],
      populationDetermined: true,
      criteria: [
        {
          acId: 'AC-1',
          status: 'PASS',
          verified: true,
          reasonCodes: [],
          records: [],
          subcases: [],
        },
      ],
    };
    assert.deepEqual(formatQaAuditSummary(audit), [
      'Reported ACs: 1, PASS: 1, verified: 1, AC population: confirmed',
      'PASS: the tests mapped to the AC passed. It does not show that they cover the AC or that its expected value is right.',
    ]);
  });

  test('without a PASS the summary does not explain what PASS means (#3174)', () => {
    const audit = {
      accepted: true,
      globalReasonCodes: [],
      populationDetermined: true,
      criteria: [
        {
          acId: 'AC-1',
          status: 'FAIL',
          verified: false,
          reasonCodes: [],
          records: [],
          subcases: [],
        },
      ],
    };
    assert.deepEqual(formatQaAuditSummary(audit), [
      'Reported ACs: 1, PASS: 0, verified: 0, AC population: confirmed',
    ]);
  });

  test('AC ids come from the audit, so a redacted id stays redacted', async () => {
    const evidence = structuredClone(BASE.evidence);
    evidence.target.acceptanceCriteria[0].id = 'AC-SECRET';
    evidence.verification[0].acId = 'AC-SECRET';
    const audit = await evaluateQaEvidence({
      evidence: JSON.stringify(evidence),
      population: null,
      observed: { head: evidence.target.subjectRevision, dirty: false },
      redact: (text) => ({
        text: text.replaceAll('AC-SECRET', '[REDACTED]'),
        count: text.includes('AC-SECRET') ? 1 : 0,
      }),
    });
    const summary = formatQaAuditSummary(audit).join('\n');
    assert.match(summary, /<redacted-id-1>/);
    assert.doesNotMatch(summary, /AC-SECRET/);
  });

  test('counted codes come first, then record-only, then codes the evidence cannot clear; top 5 only', () => {
    const codes = [
      'QA_AC_POPULATION_UNKNOWN',
      'QA_INDEPENDENCE_UNKNOWN',
      'QA_VERIFICATION_FLAKY',
      'QA_TARGET_REVISION_STALE',
      'QA_EXECUTION_COMMAND_MISSING',
    ];
    const audit = {
      accepted: true,
      criteria: ['AC-1', 'AC-2', 'AC-3', 'AC-4'].map((acId, index) => ({
        acId,
        reasonCodes: index === 0 ? codes : codes.filter((code) => code !== 'QA_VERIFICATION_FLAKY'),
        records: ['QA_CONTROL_MISSING'],
        subcases: [],
      })),
    };
    const summary = formatQaAuditSummary(audit);
    assert.equal(summary[0], 'QA evidence audit findings (top 5 of 6 reason codes):');
    assert.deepEqual(summary.slice(1, 6), [
      '  QA_TARGET_REVISION_STALE [uncount]: 4 AC (AC-1, AC-2, AC-3, +1 more)',
      '  QA_EXECUTION_COMMAND_MISSING [uncount]: 4 AC (AC-1, AC-2, AC-3, +1 more)',
      '  QA_VERIFICATION_FLAKY [uncount]: 1 AC (AC-1)',
      '  QA_CONTROL_MISSING [record]: 4 AC (AC-1, AC-2, AC-3, +1 more)',
      '  QA_AC_POPULATION_UNKNOWN [uncount-all]: 4 AC (AC-1, AC-2, AC-3, +1 more)',
    ]);
  });
});

describe('QA_AUDIT_NEXT_STEPS covers the contract', () => {
  test('the §12 table of the contract lists the same codes as QA_REASON_CODES', () => {
    assert.ok(CONTRACT_CODES.length > 0);
    assert.deepEqual([...CONTRACT_CODES].sort(), Object.keys(QA_REASON_CODES).sort());
  });

  test('every code that leaves the evidence accepted has its own step; reject codes use the generic one', () => {
    for (const code of CONTRACT_CODES) {
      const generic = `See ${code} in the reason code table (§12) of the QA evidence contract.`;
      if (QA_REASON_CODES[code] === 'reject') {
        assert.equal(qaAuditNextStep(code), generic, code);
      } else {
        assert.ok(Object.hasOwn(QA_AUDIT_NEXT_STEPS, code), code);
        assert.notEqual(qaAuditNextStep(code), generic, code);
      }
    }
  });

  test('the table holds no code the contract does not list', () => {
    for (const code of Object.keys(QA_AUDIT_NEXT_STEPS)) {
      assert.ok(CONTRACT_CODES.includes(code), code);
    }
  });

  test('a code outside the table gets the generic line', () => {
    assert.equal(
      qaAuditNextStep('QA_NOT_A_CODE'),
      'See QA_NOT_A_CODE in the reason code table (§12) of the QA evidence contract.'
    );
  });
});

describe('QA diagnostics after successful matching (#3089)', () => {
  // No filesystem roots: log references are unresolved on every platform.
  async function fivePasses(supplemented) {
    const evidence = structuredClone(BASE.evidence);
    const ids = Array.from({ length: 5 }, (_, i) => `AC-${i + 1}`);
    evidence.target.acceptanceCriteria = ids.map((id) =>
      supplemented ? { id, expected: { source: 'derived', value: 'PRIVATE_EXPECTATION' } } : { id }
    );
    evidence.verification = ids.map((acId) => {
      const result = structuredClone(BASE.evidence.verification[0]);
      result.acId = acId;
      delete result.controls;
      if (!supplemented) {
        delete result.basis;
        result.attempts[0].assertions = { total: 0, passed: 0 };
      }
      return result;
    });
    if (!supplemented) {
      delete evidence.execution;
      delete evidence.environment;
    }
    return auditQaEvidence({
      evidence: JSON.stringify(evidence),
      observed: { head: evidence.target.subjectRevision, dirty: false },
    });
  }

  for (const [supplemented, count] of [
    [false, 10],
    [true, 5],
  ]) {
    test(`five PASS with ${count} reasons preserve the top five and expose host constraints`, async () => {
      const audit = await fivePasses(supplemented);
      assert.equal(audit.accepted, true, JSON.stringify(audit.violations));
      const before = JSON.stringify(audit);
      const lines = formatQaAuditSummary(audit);
      assert.equal(lines[0], `QA evidence audit findings (top 5 of ${count} reason codes):`);
      assert.equal(lines[6], 'QA evidence audit next steps:');
      if (!supplemented)
        assert.doesNotMatch(
          lines.slice(1, 6).join(' '),
          /QA_AC_POPULATION_UNKNOWN|QA_INDEPENDENCE_UNKNOWN/
        );
      const text = lines.join('\n');
      assert.match(text, /Reported ACs: 5, PASS: 5, verified: 0, AC population: unknown/);
      assert.match(text, /Host limits: .*QA_AC_POPULATION_UNKNOWN.*QA_INDEPENDENCE_UNKNOWN/);
      assert.match(text, /Record only .*QA_CONTROL_MISSING/);
      assert.match(text, /Artifact access: .*macOS/);
      if (supplemented) assert.match(text, /sourced label alone cannot establish host trust/);
      assert.doesNotMatch(text, /PRIVATE_EXPECTATION|logs\/pass.txt|verified: 0\/5|UNVERIFIED/);
      assert.equal(JSON.stringify(audit), before);
    });
  }

  test('record-only findings do not erase verification or imply completion', () => {
    const text = formatQaAuditSummary({
      accepted: true,
      populationDetermined: true,
      projection: { total: 1, verified: 1, unverified: 0 },
      criteria: [{ acId: 'A', status: 'PASS', verified: true, records: ['QA_CONTROL_MISSING'] }],
    }).join('\n');
    assert.match(text, /PASS: 1, verified: 1, AC population: confirmed/);
    assert.doesNotMatch(text, /Host limits|Artifact access|COMPLETE/);
  });

  for (const [outcome, extra] of [
    ['failed-only', []],
    ['unconfirmed-only', ['QA_TARGET_EXPECTED_SOURCE_UNTRUSTED']],
  ]) {
    test(`display preserves FAIL classification: ${outcome}`, () => {
      const audit = {
        accepted: true,
        populationDetermined: true,
        projection: { total: 1, verified: 0, unverified: 1 },
        criteria: [
          {
            acId: 'A',
            status: 'FAIL',
            verified: false,
            reasonCodes: ['QA_VERIFICATION_NOT_PASS', ...extra],
          },
        ],
      };
      const before = classifyQaAudit(audit);
      assert.equal(before.outcome, outcome);
      const text = formatQaAuditSummary(audit).join('\n');
      assert.deepEqual(classifyQaAudit(audit), before);
      assert.match(text, /PASS: 0, verified: 0, AC population: confirmed/);
      if (extra.length) assert.match(text, /Host limits: .*QA_TARGET_EXPECTED_SOURCE_UNTRUSTED/);
      else assert.doesNotMatch(text, /Host limits/);
      assert.match(text, /QA_VERIFICATION_NOT_PASS/);
      assert.doesNotMatch(text, /QA_INDEPENDENCE_UNKNOWN|QA_AC_POPULATION_UNKNOWN|UNVERIFIED/);
    });
  }
});
