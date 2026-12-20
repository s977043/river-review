import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compileReviewArtifactValidator } from './helpers/schema-validator.mjs';

const validate = compileReviewArtifactValidator();
const base = { version: '1', timestamp: '2026-12-20T00:00:00Z', phase: 'upstream' };
const skipped = { id: 'independent-review-synthesis', reasons: ['not-verify-skill'] };
const diagnostic = 'rr-cli-verify: review-self / review-external のいずれも解決できませんでした';

test('verify v1 rejects diagnostic status and singular skip reason', () => {
  assert.equal(validate({ ...base, status: 'no-review-input' }), false);
  const artifact = { ...base, status: 'ok', plan: { skippedSkills: [skipped] } };
  assert.ok(validate(artifact), JSON.stringify(validate.errors));
  artifact.plan.skippedSkills = [{ id: skipped.id, reason: 'not-verify-skill' }];
  assert.equal(validate(artifact), false);
});

for (const suffix of ['', '.en']) {
  const doc = readFileSync(
    new URL('../pages/reference/cli-review-verify-spec' + suffix + '.md', import.meta.url),
    'utf8'
  );
  test('verify v1 spec and examples ' + suffix, () => {
    assert.doesNotMatch(
      doc,
      /--advisory-only|\breason:\s*(?:\[\s*)?"not-verify-skill"|status: no-review-input|\x60no-review-input\x60/
    );
    assert.ok(doc.includes('reasons: ["not-verify-skill"]'));
    assert.match(
      doc.split('\n').find((line) => line.startsWith('> ')),
      /exit(?: with code)? 3/
    );
    assert.ok(
      doc.includes(suffix ? 'zero eligible skills returns error / 1' : '対象がゼロなら error / 1')
    );
    assert.match(doc, /\| `2`[^\n]+\n\| `3`/);
    assert.ok(doc.includes(diagnostic));
    const examples = JSON.parse(doc.split('```json\n')[1].split('\n```')[0]);
    assert.deepEqual(
      examples.map((x) => [x.mode, x.exit, x.artifact.status, x.artifact.debug.verifyOutcome]),
      [
        ['run', 0, 'ok', 'complete'],
        ['run', 0, 'ok', 'partial'],
        ['dry-run', 0, 'ok', 'not-run'],
        ['estimate', 0, 'ok', 'not-run'],
        ['dry-run', 1, 'error', 'not-run'],
        ['run', 1, 'error', 'failed'],
        ['run', 0, 'skipped-by-label', 'not-run'],
        ['run', 1, 'error', 'not-run'],
      ]
    );
    for (const { artifact } of examples)
      assert.ok(validate(artifact), JSON.stringify(validate.errors));
    assert.equal(examples[4].artifact.debug.reason, 'no-review-input');
    assert.equal(examples[4].stderr, diagnostic);
    assert.deepEqual(examples[7].artifact.plan.skippedSkills, [skipped]);
    assert.equal(examples[7].artifact.debug.reason, 'no-eligible-skill');
  });
}

// Pin the current shared parser separately from the proposed execution contract.
for (const [flag, value, code, message] of [
  ['--phase', 'invalid', 1, /--phase/],
  ['--planner', 'invalid', 1, /--planner/],
  ['--artifact', 'malformed', 1, /--artifact/],
  ['--artifact', 'unknown-id=notes.md', 3, /not implemented yet/],
  ['--output', 'text', 3, /Output format "text" is not implemented yet/],
]) {
  test('current review verify ' + flag + ' ' + value, async () => {
    const { runCliInProcess } = await import('./helpers/cli.mjs');
    const r = await runCliInProcess(['review', 'verify', flag, value], { cwd: process.cwd() });
    assert.equal(r.code, code, r.stderr);
    assert.match(r.stderr, message);
  });
}
