import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fixture, cases } from './fixtures/file-handoff/cases.mjs';
import { projectHandoff } from '../src/lib/file-handoff.mjs';
for (const [name, mutate, expected] of cases)
  test('handoff ' + name, () => {
    const { manifest, input } = fixture();
    mutate(input);
    const before = structuredClone(input);
    const { rows } = projectHandoff(manifest, input);
    assert.deepEqual(input, before);
    assert.deepEqual(
      rows.map((row) => row.execution),
      ['unknown', expected, 'unknown', 'unknown']
    );
    assert.deepEqual(rows[1].questions, input.questions);
    assert.equal(rows[0].units.length, 2);
    assert.deepEqual(
      rows.slice(2).map((x) => x.selection),
      ['configured_exclusion', 'diff_optimization']
    );
  });
test('partial population and legacy coverage remain visible', () => {
  const { manifest, input } = fixture();
  manifest.complete = false;
  input.reviewCoverage = null;
  const result = projectHandoff(manifest, input);
  assert.equal(result.complete, false);
  assert.equal(result.rows[0].selection, 'unknown');
  input.base = 'wrong';
  assert.throws(() => projectHandoff(manifest, input));
});
