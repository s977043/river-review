// #3163: synthetic shadow only. The independent collector owns the manifest and
// receipt ledger. These fixtures do not authenticate a real VM or replace QA.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { main } from '../scripts/qa-evidence-from-junit.mjs';
import { parseJunitXml } from '../src/lib/qa-evidence-junit.mjs';

const plan = { 'AC-1': ['local > edit'], 'AC-2': ['local > submit'] };
const target = ['--repository', 'sample/local', '--revision', 'b'.repeat(40)];
const digest = (value) => createHash('sha256').update(value).digest('hex');
const patch = 'synthetic change';
const identity = {
  trial: 'T7',
  run: 'R1',
  attempt: 2,
  vm: 'V2',
  base: 'a'.repeat(40),
  revision: target[3],
  environment: 'fixture-v1',
};
const report = (names = ['edit', 'submit'], source = identity) =>
  '<testsuite name="local"><!-- ' +
  JSON.stringify(source) +
  ' -->' +
  names.map((name) => '<testcase name="' + name + '"/>').join('') +
  '</testsuite>';

function cli(args) {
  let stdout = '',
    stderr = '';
  const code = main([...target, ...args], {
    stdout: (t) => {
      stdout += t;
    },
    stderr: (t) => {
      stderr += t;
    },
  });
  assert.equal(code, 0, stderr);
  return JSON.parse(stdout);
}

// One synthetic operation per trial. Contradictions take precedence over gaps.
function inspect(expected, observed, evidence) {
  const gaps = [];
  const conflicts = [];
  for (const [key, value] of Object.entries(expected)) {
    if (observed[key] == null) gaps.push(key);
    else if (observed[key] !== value) conflicts.push(key);
  }
  const parsed = parseJunitXml(observed.xml);
  assert.equal(parsed.ok, true);
  assert.equal(evidence.artifacts.refs[0].sha256, digest(observed.xml));
  const names = parsed.testcases.map((c) => c.fullName);
  const planned = Object.values(plan).flat();
  if (new Set(names).size !== names.length) conflicts.push('duplicate');
  if (names.some((name) => !planned.includes(name))) conflicts.push('unexpected');
  if (planned.some((name) => !names.includes(name))) gaps.push('coverage');
  for (const ac of Object.keys(plan)) {
    const status = evidence.verification.find((v) => v.acId === ac)?.status;
    if (status === 'FAIL') conflicts.push(ac);
    else if (status !== 'PASS') gaps.push(ac);
  }
  if (observed.approval === 'denied' && observed.receipts > 0) conflicts.push('unauthorized');
  return { verdict: conflicts.length ? 'FAIL' : gaps.length ? 'HOLD' : 'PASS', conflicts, gaps };
}

test('NOCA shadow: synthetic evidence against a predeclared plan', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'rr-noca-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const map = join(dir, 'plan.json');
  const xmlPath = join(dir, 'report.xml');
  const skeleton = cli(['--skeleton', ...Object.keys(plan).flatMap((id) => ['--ac', id])]);
  assert.deepEqual(
    skeleton.verification.map((v) => v.acId),
    Object.keys(plan)
  );
  writeFileSync(map, JSON.stringify(plan));
  const rows = [
    ['clean', {}, 'PASS'],
    ['missing case', { names: ['edit'] }, 'HOLD', 'coverage'],
    ['duplicate case', { names: ['edit', 'submit', 'submit'] }, 'FAIL', 'duplicate'],
    ['other VM XML', { source: { ...identity, vm: 'V1' } }, 'FAIL', 'junit'],
    ['prior attempt XML', { source: { ...identity, attempt: 1 } }, 'FAIL', 'junit'],
    ['same XML, different VM', { vm: 'V1' }, 'FAIL', 'vm'],
    ['same XML, prior attempt', { attempt: 1 }, 'FAIL', 'attempt'],
    ['missing approval', { approval: null }, 'HOLD', 'approval'],
    ['unplanned case', { names: ['edit', 'submit', 'extra'] }, 'FAIL', 'unexpected'],
    ['environment drift', { environment: 'fixture-v2' }, 'FAIL', 'environment'],
    ['different trial', { trial: 'T6' }, 'FAIL', 'trial'],
    ['wrong base', { base: 'c'.repeat(40) }, 'FAIL', 'base'],
    ['wrong revision', { revision: 'd'.repeat(40) }, 'FAIL', 'revision'],
    ['changed patch', { patch: 'other' }, 'FAIL', 'patchDigest'],
    ['missing audit', { finalAudit: null }, 'HOLD', 'finalAudit'],
    ['denied write', { approval: 'denied' }, 'FAIL', 'unauthorized'],
    ['missing ledger', { receipts: null }, 'HOLD', 'receipts'],
    ['double write', { receipts: 2 }, 'FAIL', 'receipts'],
    ['conflict with missing audit', { run: 'R2', finalAudit: null }, 'FAIL', 'run'],
    ['failed case', { failure: true }, 'FAIL', 'AC-1'],
  ];
  for (const [name, mutation, verdict, reason] of rows) {
    await t.test(name, () => {
      // Coverage defects may already exist when the trusted collector hashes the report.
      const original = mutation.failure
        ? report().replace('name="edit"/>', 'name="edit"><failure/></testcase>')
        : report(mutation.names);
      const expected = {
        ...identity,
        junit: digest(original),
        patchDigest: digest(patch),
        approval: 'approved',
        receipts: 1,
        finalAudit: 'PASS',
      };
      const xml = mutation.source ? report(mutation.names, mutation.source) : original;
      writeFileSync(xmlPath, xml);
      const evidence = cli(['--map', map, '--junit', xmlPath, '--artifact-path', 'report.xml']);
      const observed = {
        ...identity,
        approval: 'approved',
        receipts: 1,
        finalAudit: 'PASS',
        ...mutation,
        xml,
        junit: digest(xml),
        patchDigest: digest(mutation.patch ?? patch),
      };
      const result = inspect(expected, observed, evidence);
      assert.equal(result.verdict, verdict);
      if (reason)
        assert.ok(
          (verdict === 'FAIL' ? result.conflicts : result.gaps).includes(reason),
          JSON.stringify(result)
        );
      if (mutation.source || name === 'duplicate case')
        assert.ok(evidence.verification.every((v) => v.status === 'PASS'));
    });
  }
});
