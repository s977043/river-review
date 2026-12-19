// Shadow only. Project two selectors from the public map onto synthetic JUnit.
// No test is skipped and no evidence is promoted to a completion decision.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { convertJunitToQaEvidence, parseJunitXml } from '../src/lib/qa-evidence-junit.mjs';

const map = JSON.parse(
  readFileSync(new URL('./fixtures/qa-dogfood/ac-test-map.json', import.meta.url), 'utf8')
);
const suite = 'negative fixtures (CASES)';
const exact = map['AC-reason-codes'].find(
  (x) => typeof x === 'string' && x.startsWith(suite + ' > ')
);
const glob = map['AC-negative-scenarios'].find((x) => x.glob === suite + ' > *');
assert.ok(exact && glob);
const shared = exact.slice(suite.length + 3);
const sibling = 'synthetic sibling';
const mapping = { 'AC-reason-codes': [exact], 'AC-negative-scenarios': [glob] };
function report(first, second) {
  const row = (name, body) =>
    body === null ? '' : '<testcase name="' + name + '">' + body + '</testcase>';
  return (
    '<testsuite name="' + suite + '">' + row(shared, first) + row(sibling, second) + '</testsuite>'
  );
}
function project(first, second) {
  const junit = report(first, second);
  const result = convertJunitToQaEvidence({
    junit: Buffer.from(junit),
    mapping,
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'synthetic.xml' },
    startedAt: '2026-01-01T00:00:00Z',
  });
  assert.equal(result.ok, true, JSON.stringify(result.error));
  return Object.fromEntries(result.evidence.verification.map((v) => [v.acId, v.status]));
}
for (const [label, first, second, a, b] of [
  ['both pass', '', '', 'PASS', 'PASS'],
  ['missing exact', null, '', 'NOT_RUN', 'PASS'],
  ['shared failure', '<failure/>', '', 'FAIL', 'FAIL'],
  ['sibling failure', '', '<failure/>', 'PASS', 'FAIL'],
  ['sibling skipped', '', '<skipped/>', 'PASS', 'SKIP'],
  ['missing sibling', '', null, 'PASS', 'PASS'],
  ['empty', null, null, 'NOT_RUN', 'NOT_RUN'],
]) {
  test('selector overlap: ' + label, () =>
    assert.deepEqual(project(first, second), { 'AC-reason-codes': a, 'AC-negative-scenarios': b })
  );
}

// Synthetic expected inventory frozen separately from the observed report.
// Presence is not evidence of a passing assertion.
const other = suite + ' > ' + sibling;
const expected = [exact, other];
function missing(xml) {
  const parsed = parseJunitXml(Buffer.from(xml));
  assert.equal(parsed.ok, true);
  const observed = new Set(parsed.testcases.map((t) => t.fullName));
  return expected.filter((name) => !observed.has(name));
}
for (const [label, xml, gaps] of [
  ['complete', report('', ''), []],
  ['missing exact', report(null, ''), [exact]],
  ['missing sibling', report('', null), [other]],
  ['empty', report(null, null), expected],
  ['skip is present', report('', '<skipped/>'), []],
  ['failure is present', report('<failure/>', ''), []],
  ['same name in another suite', report('', '').replace(suite, 'other'), expected],
  ['duplicate cannot replace sibling', report('', '').replace(sibling, shared), [other]],
]) {
  test('expected inventory: ' + label, () => assert.deepEqual(missing(xml), gaps));
}

// #3125: the impact list is fixed before looking at the output. Keep both ACs.
// Only measure omission alerts on all-pass subsets, never a completion verdict.
const third = suite + ' > unchanged regression';
const planned = [exact, other, third];
const impacted = [other];
function observe(xml, arm) {
  const result = convertJunitToQaEvidence({
    junit: Buffer.from(xml),
    mapping,
    repository: 'owner/name',
    subjectRevision: 'a'.repeat(40),
    artifact: { root: 'repository', path: 'synthetic.xml' },
    startedAt: '2026-01-01T00:00:00Z',
  });
  assert.equal(result.ok, true);
  const absent = result.evidence.verification.some((v) => v.status === 'NOT_RUN');
  if (arm === 'B0') return absent;
  const parsed = parseJunitXml(Buffer.from(xml));
  assert.equal(parsed.ok, true);
  const seen = new Set(parsed.testcases.map((t) => t.fullName));
  const inventory = arm === 'C1' ? impacted : planned;
  return absent || inventory.some((name) => !seen.has(name));
}
const reports = Array.from({ length: 8 }, (_, mask) =>
  report(mask & 1 ? '' : null, mask & 2 ? '' : null).replace(
    '</testsuite>',
    (mask & 4 ? '<testcase name="unchanged regression"/>' : '') + '</testsuite>'
  )
);
test('shadow omission alerts on all subsets of three planned names', () => {
  for (const [arm, alerts] of Object.entries({
    B0: [0, 2, 4, 6],
    C1: [0, 1, 2, 4, 5, 6],
    C2: [0, 1, 2, 3, 4, 5, 6],
  })) {
    assert.deepEqual(
      reports.flatMap((xml, i) => (observe(xml, arm) ? [i] : [])),
      alerts,
      arm
    );
  }
});
