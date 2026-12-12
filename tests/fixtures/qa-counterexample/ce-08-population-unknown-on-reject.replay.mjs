// CE-08 / INV-15 (P5, rejection path): on the production path the audit result carries
// QA_AC_POPULATION_UNKNOWN. Whether a rejected audit needs it is a decision for humans (§8).
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { auditQaEvidence } = await importTarget('src/lib/qa-evidence.mjs');

test('INV-15: a rejected audit on the production path still reports QA_AC_POPULATION_UNKNOWN', async () => {
  const audit = await auditQaEvidence({ evidence: '{}', population: null });
  assert.equal(audit.accepted, false);
  assert.equal(audit.populationDetermined, false);
  assert.ok(
    JSON.stringify(audit).includes('QA_AC_POPULATION_UNKNOWN'),
    'QA_AC_POPULATION_UNKNOWN appears nowhere in the rejected audit'
  );
});
