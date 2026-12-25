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
test('keep critical issues with empty findings and mark missing scope', () => {
  const { manifest, input } = fixture();
  input.issues = [{ id: 'alert', severity: 'critical', file: 'template' }];
  input.reviewCoverage.fileScope.selected.pop();
  input.evidence[0].method = 'grep';
  const report = projectHandoff(manifest, input);
  assert.equal(report.scopeComplete, false);
  assert.equal(report.rows[1].execution, 'unknown');
  assert.equal(report.rows[1].findings[0].severity, 'critical');
});
test('scope detects conflicts, duplicate and extra paths, including a valid space name', () => {
  const { manifest, input } = fixture();
  manifest.changes.push({ path: ' ' });
  const selected = input.reviewCoverage.fileScope.selected;
  selected.push(' ');
  assert.equal(projectHandoff(manifest, input).scopeComplete, true);
  for (const path of [' ', 'other', 'large']) {
    selected.push(path);
    assert.equal(projectHandoff(manifest, input).scopeComplete, false);
    selected.pop();
  }
});
test('unknown exclusion reasons cannot assert selection', () => {
  const { manifest, input } = fixture();
  input.reviewCoverage.fileScope.excluded[0].reasonCode = 'selected';
  const result = projectHandoff(manifest, input);
  assert.equal(result.rows[2].selection, 'unknown');
  assert.equal(result.scopeComplete, false);
});
