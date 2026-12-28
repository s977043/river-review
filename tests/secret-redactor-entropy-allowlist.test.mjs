import assert from 'node:assert/strict';
import test from 'node:test';
import { redactText, shannonEntropy } from '../src/lib/secret-redactor.mjs';

const synthetic = 'Aa9K5ZqY3LxS7cFr8uG2Bv4Mh6jW';

test('#2203 built-in sample words do not suppress high-entropy detection', () => {
  const sample = synthetic + 'example';
  const control = synthetic + 'exampel';
  assert.equal(shannonEntropy(sample), shannonEntropy(control));
  for (const token of [
    control,
    sample,
    'DuMmY' + synthetic,
    'placeholder' + synthetic,
    synthetic + 'test-key',
    synthetic + 'fake-key' + synthetic,
  ]) {
    assert.ok(shannonEntropy(token) >= 4.5);
    assert.deepEqual(redactText('header: ' + token), {
      text: 'header: <REDACTED:highEntropy>',
      hits: [{ category: 'highEntropy', count: 1 }],
    });
  }
});

test('#2203 entropy fallback keeps ordinary samples and respects caller policy', () => {
  for (const text of ['example-value', 'test-key', 'placeholder', 'dummy'.repeat(8)]) {
    assert.deepEqual(redactText(text), { text, hits: [] });
  }
  const text = synthetic + 'example';
  for (const opts of [
    { allowlist: ['EXAMPLE'] },
    { highEntropy: false },
    { entropyThreshold: 5 },
  ]) {
    assert.deepEqual(redactText(text, opts), { text, hits: [] });
  }
});
