// CE-08 / INV-15 (P5, rejection path): on the production path the audit result carries
// QA_AC_POPULATION_UNKNOWN. Whether a rejected audit needs it is a decision for humans (§8).
import assert from 'node:assert/strict';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { auditQaEvidence } = await importTarget('src/lib/qa-evidence.mjs');

test('[break] INV-15: a rejected production audit still reports QA_AC_POPULATION_UNKNOWN', async () => {
  const audit = await auditQaEvidence({ evidence: '{}', population: null });
  if (audit.accepted !== false || audit.populationDetermined !== false) {
    throw new Error('precondition: the audit is not a rejected one with no population');
  }
  assert.ok(
    JSON.stringify(audit).includes('QA_AC_POPULATION_UNKNOWN'),
    'QA_AC_POPULATION_UNKNOWN appears nowhere in the rejected audit'
  );
});
