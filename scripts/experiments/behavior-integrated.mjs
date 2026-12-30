// Shadow only: replay synthetic assertions, preserving the production audit outcome.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { auditQaEvidence } from '../../src/lib/qa-evidence.mjs';

function pinned(path, digest) {
  const bytes = readFileSync(path);
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw new Error('Input drift');
  return JSON.parse(bytes);
}
const source = pinned(
  process.argv[2],
  'ced24924ac3bb05213def3328409fbf064e55490c9a067c2637acbf1e974eaef'
);
const cases = pinned(
  process.argv[3],
  '4c7b946822bec5efc2811fbc5ac5b2e98a41df29e99dda88032a22a2152c9e82'
);
const base = JSON.parse(
  readFileSync(new URL('../../tests/fixtures/qa-evidence/base.json', import.meta.url))
);
async function audit(item, historical = false) {
  const { evidence, context } = structuredClone(base);
  const { population, observed } = context;
  population.criteria[0].expected = item.expected;
  delete population.source;
  population.trusted = false;
  if (historical) {
    population.source = {
      path: 'docs/working/TASK-0147/plan.md',
      sha256: source.plan.slice(7),
      approvalRef: source.record,
    };
  }
  const ac = evidence.target.acceptanceCriteria[0];
  ac.expected.value = item.missing ? item.expected : item.asserted;
  ac.expected.sourceRef = historical ? source.record : 'synthetic';
  if (item.stale) evidence.target.subjectRevision = 'f'.repeat(40);
  evidence.artifacts.refs = [];
  if (item.missing) evidence.verification = [];
  else {
    const v = evidence.verification[0];
    const attempt = v.attempts[0];
    const pass = item.asserted === item.observed;
    delete v.controls;
    v.status = attempt.status = pass ? 'PASS' : 'FAIL';
    attempt.assertions = { total: 1, passed: Number(pass) };
    attempt.exitCode = pass ? 0 : 1;
    attempt.command = 'synthetic assertion replay';
    evidence.artifacts.refs.push({
      id: attempt.logRef,
      root: 'repository',
      path: 'synthetic-replay.json',
      sha256: createHash('sha256').update(JSON.stringify({ item, pass })).digest('hex'),
    });
  }
  const result = await auditQaEvidence({
    evidence: JSON.stringify(evidence),
    population,
    observed,
    roots: {},
  });
  if (!result.accepted || result.criteria.length !== 1)
    throw new Error(JSON.stringify(result.violations));
  return result.criteria[0];
}

const rows = [];
for (const item of cases) {
  const current = await audit(item);
  const reference = [];
  if (current.reasonCodes.includes('QA_TARGET_REVISION_STALE')) reference.push('revision');
  if (current.reasonCodes.includes('QA_VERIFICATION_AC_MISSING')) reference.push('missing');
  const shadow = [...reference];
  if (!item.missing && !item.stale) {
    if (item.testVersion !== item.version) shadow.push('expired');
    else {
      if (item.expected !== item.observed) shadow.push('implementation');
      if (item.expected !== item.asserted) shadow.push('expectation');
    }
  }
  rows.push({ id: item.id, current, reference, shadow });
}
const historical = await audit({ ...source, missing: true }, true);
process.stdout.write(JSON.stringify({ source, historical, rows }, null, 2) + '\n');
