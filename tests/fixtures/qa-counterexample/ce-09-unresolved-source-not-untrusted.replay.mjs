// CE-09 / INV-16 (P4 + X14): on the production path, where no source is trusted, an AC whose
// expected value cites a source gets QA_TARGET_EXPECTED_SOURCE_UNTRUSTED, also when the source
// does not resolve.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { importTarget } from './target.mjs';

const { auditQaEvidence } = await importTarget('src/lib/qa-evidence.mjs');
const fixtures = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../qa-evidence');
const { evidence } = JSON.parse(fs.readFileSync(path.join(fixtures, 'base.json'), 'utf8'));

async function codesWithSpecAt(specPath) {
  const copy = structuredClone(evidence);
  copy.artifacts.refs.find((ref) => ref.id === 'spec-ac-1').path = specPath;
  const audit = await auditQaEvidence({
    evidence: JSON.stringify(copy),
    population: null,
    observed: { head: copy.target.subjectRevision, dirty: false, changedFiles: [] },
    roots: { repository: path.join(fixtures, 'repo') },
  });
  if (!audit.accepted) throw new Error('precondition: the evidence was rejected');
  return JSON.stringify(audit.criteria);
}

test('INV-16: a resolved head-side source is untrusted (control for the [break] test)', async () => {
  assert.match(await codesWithSpecAt('spec/ac-1.txt'), /QA_TARGET_EXPECTED_SOURCE_UNTRUSTED/);
});

test('[break] INV-16: an unresolved head-side source is still untrusted', async () => {
  const codes = await codesWithSpecAt('spec/missing.txt');
  if (!codes.includes('QA_TARGET_EXPECTED_SOURCE_UNRESOLVED')) {
    throw new Error('precondition: the source resolved');
  }
  assert.match(codes, /QA_TARGET_EXPECTED_SOURCE_UNTRUSTED/);
});
