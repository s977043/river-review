// Issue #3012 item 2: can the reproduced counterexample findings of the PoC
// (docs/development/2994-qa-counterexample-poc.md §7.3) be fed to the existing
// buildQaPlan input unchanged? Comparison and limits:
// docs/development/3012-qa-counterexample-findings-to-plan.md.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { buildQaPlan } from '../src/lib/qa-plan.mjs';

import { compileSchemaFile } from './helpers/schema-validator.mjs';

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const input = readJson('./fixtures/qa-counterexample/findings-to-plan.json');
const validate = compileSchemaFile('qa-plan.schema.json', {
  ajvOptions: { allErrors: true, strict: true },
});

test('the fixture AC list is the AC list of the self-QA map', () => {
  const mapIds = Object.keys(readJson('./fixtures/qa-dogfood/ac-test-map.json'));
  assert.deepEqual(
    input.acceptanceCriteria.map((ac) => ac.id),
    mapIds
  );
});

test('the fixture holds exactly the public reproduced findings of the PoC (§7.3)', () => {
  assert.deepEqual(
    input.findings.map((f) => [f.id, f.criterionRefs]),
    [
      ['CE-02', ['INV-08']],
      ['CE-08', ['INV-15']],
      ['CE-09', ['INV-16']],
    ]
  );
});

test('the mapped findings give a plan the schema accepts, with one additional item each', () => {
  const plan = buildQaPlan(input);
  assert.equal(validate(plan), true, JSON.stringify(validate.errors));
  assert.equal(plan.basic.length, 5);
  assert.deepEqual(
    plan.additional.map(({ id, findingId }) => [id, findingId]),
    [
      ['finding:CE-02', 'CE-02'],
      ['finding:CE-08', 'CE-08'],
      ['finding:CE-09', 'CE-09'],
    ]
  );
});

test('what the mapping cannot carry: origin, severity and the rule-to-AC link', () => {
  for (const item of buildQaPlan(input).additional) {
    assert.equal(item.origin, 'review-finding', item.id);
    assert.equal(item.priority, 'P2', item.id);
    assert.equal(item.duplicateOf, null, item.id);
  }
});
