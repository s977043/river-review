import assert from 'node:assert/strict';
import test from 'node:test';
import { redactText } from '../src/lib/secret-redactor.mjs';

test('#2203 a sample word in a sensitive env value does not exempt it', () => {
  for (const word of ['example', 'DUMMY', 'placeholder', '<missing>', 'test-key', 'fake-key']) {
    for (const quote of ['', '"', "'"]) {
      const prefix = 'export SOME_SECRET = ';
      const source = prefix + quote + 'A9' + word + 'B7' + quote;
      const masked = redactText(source);
      assert.equal(masked.text, prefix + '<REDACTED:envAssignment>');
      assert.deepEqual(masked.hits, [{ category: 'envAssignment', count: 1 }]);
      const allowed = redactText(source, { allowlist: [word] });
      assert.equal(allowed.text, source);
      assert.deepEqual(allowed.hits, []);
    }
  }
});

test('#2203 sample env names and suffixes cannot suppress sensitive assignments', () => {
  const source = 'EXAMPLE_TOKEN=abcdefgh123\nTOKEN="placeholder"extra';
  const result = redactText(source);
  assert.equal(
    result.text,
    'EXAMPLE_TOKEN=<REDACTED:envAssignment>\nTOKEN=<REDACTED:envAssignment>'
  );
  assert.deepEqual(result.hits, [{ category: 'envAssignment', count: 2 }]);
  assert.equal(redactText(source, { allowlist: ['EXAMPLE_TOKEN', 'extra'] }).text, source);
});

test('#2203 preserve complete samples, short env values and non-sensitive names', () => {
  for (const source of [
    'TOKEN=<missing>',
    'TOKEN="EXAMPLE"',
    "TOKEN='Dummy'  ",
    'TOKEN=placeholder',
    'TOKEN=test-key',
    'TOKEN=fake-key',
    'PASSWORD=example-value',
    'TOKEN=abc123',
    'LOG_LEVEL=example-log-level',
  ]) {
    const result = redactText(source);
    assert.equal(result.text, source);
    assert.deepEqual(result.hits, []);
  }
});
