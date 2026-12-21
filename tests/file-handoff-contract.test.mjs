import test from 'node:test';
import assert from 'node:assert/strict';
import { cases, fixture } from './fixtures/file-handoff/cases.mjs';
test('handoff oracle isolates one target without changing the review population', () => {
  const seen = new Set();
  for (const [label, mutate, expected] of cases) {
    const { manifest, input } = fixture();
    mutate(input);
    assert.ok(!seen.has(label));
    seen.add(label);
    assert.deepEqual(
      [
        ...input.reviewCoverage.fileScope.selected,
        ...input.reviewCoverage.fileScope.excluded.map((x) => x.path),
      ],
      manifest.changes.map((x) => x.path)
    );
    assert.equal(input.findings.length, 0);
    assert.equal(input.questions[0].path, 'template');
    const matches = input.evidence.filter((e) => e.ref === input.bindings[0].ref);
    const [e] = matches;
    const valid =
      matches.length === 1 &&
      e.path === input.bindings[0].path &&
      ['runId', 'base', 'head'].every((k) => e[k] === manifest[k]);
    assert.equal(valid ? e.execution : 'unknown', expected, label);
  }
});
