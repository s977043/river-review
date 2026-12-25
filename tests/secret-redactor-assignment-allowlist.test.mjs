import assert from 'node:assert/strict';
import test from 'node:test';
import { redactText } from '../src/lib/secret-redactor.mjs';

test('#2203 sample words inside assigned credentials do not suppress masking', () => {
  for (const word of ['EXAMPLE', 'dummy', 'test-key', 'fake-key', 'placeholder', '<missing>']) {
    const value = 'A9' + word + 'B7';
    for (const [input, expected] of [
      [`password=${value}`, 'password=<REDACTED:passwordAssignment>'],
      [JSON.stringify({ passwd: value }), '{"passwd":"<REDACTED:passwordAssignment>"}'],
    ]) {
      const result = redactText(input);
      assert.equal(result.text, expected);
      assert.deepEqual(result.hits, [{ category: 'passwordAssignment', count: 1 }]);
      assert.equal(redactText(input, { allowlist: [word] }).text, input);
    }
  }
});

test('#2203 complete documentation placeholders retain their exemption', () => {
  for (const value of ['Example', 'dummy', 'test-key', 'fake-key', 'placeholder', '<missing>']) {
    for (const input of [`password=${value}`, JSON.stringify({ pwd: value })]) {
      assert.equal(redactText(input).text, input);
    }
  }
});
