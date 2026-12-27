// CE-05 / INV-12 (X11): head-side enabled:false does not stop a value the default redactor
// replaces from reaching the audit. The candidate's wider reading (highEntropy, allowlist,
// entropyThreshold) is left out: contract §8.4 let those settings apply when this was recorded.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { importTarget } from './target.mjs';

const { qaEvidenceRedactor } = await importTarget('src/cli/commands/run.mjs');
// A token-shaped value built at run time, so that no secret-like value is committed. Fixed input
// keeps the 3 runs identical.
const secret = ['ghp', createHash('sha256').update('qa-ce-05').digest('hex').slice(0, 36)].join(
  '_'
);
const value = `token=${secret}`;

test('INV-12: the default redactor replaces the value (control for the [break] test)', () => {
  assert.ok(!qaEvidenceRedactor(undefined)(value).text.includes(secret));
});

test('[break] INV-12: enabled:false from the head side does not stop redaction', () => {
  const redact = qaEvidenceRedactor({ redact: { enabled: false } });
  assert.ok(!redact(value).text.includes(secret), 'the value passes unredacted');
});
