import assert from 'node:assert/strict';
import test from 'node:test';
import { REDACTION_PATTERN_IDS, redactText, shannonEntropy } from '../src/lib/secret-redactor.mjs';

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

test('#2203 REDACTED inside a high-entropy token is data, not a mask', () => {
  const token = synthetic + 'REDACTED';
  const control = synthetic + 'REDACTDE';
  assert.equal(shannonEntropy(token), shannonEntropy(control));
  for (const value of [control, token, 'REDACTED' + synthetic, 'AbREDACTED' + synthetic]) {
    const prefix = '<REDACTED:passwordAssignment>';
    const result = redactText(prefix + value);
    assert.deepEqual(result, {
      text: prefix + '<REDACTED:highEntropy>',
      hits: [{ category: 'highEntropy', count: 1 }],
    });
    assert.deepEqual(redactText(result.text), { text: result.text, hits: [] });
  }
});

test('#2203 REDACTED tokens keep explicit policy and named masks are counted once', () => {
  const token = synthetic + 'REDACTED';
  for (const opts of [
    { allowlist: ['REDACTED'] },
    { highEntropy: false },
    { entropyThreshold: 6 },
  ]) {
    assert.deepEqual(redactText(token, opts), { text: token, hits: [] });
  }
  assert.deepEqual(redactText('PASSWORD=' + token), {
    text: 'PASSWORD=<REDACTED:passwordAssignment>',
    hits: [{ category: 'passwordAssignment', count: 1 }],
  });
});

test('#2203 every generated marker survives the entropy fallback at the lowest threshold', () => {
  const text = REDACTION_PATTERN_IDS.map((id) => `<REDACTED:${id}>`).join('');
  assert.deepEqual(redactText(text, { entropyThreshold: 0 }), { text, hits: [] });
});
