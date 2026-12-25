import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { ids, run, control, score } from '../scripts/experiments/qa-ai/stopping.mjs';

test('bounded counter matches reference and separates all nine edge changes', () => {
  let words = [''];
  for (let i = 0; i < 5; i++) words = ['', ...words.flatMap((w) => [w + 'u', w + 'd', w + 'z'])];
  assert.equal(new Set(words).size, 364);
  for (const w of words) assert.equal(run(w).state, control(w));
  assert.equal(
    new Set([undefined, ...ids].map((id) => words.map((w) => run(w, id).state).join(''))).size,
    10
  );
});

test('wrong output, invalid input and reset masking are distinct', () => {
  const rest = [
    ['', 0],
    ['z', 0],
    ['zz', 0],
  ];
  const a = score([['uz', 0], ...rest]);
  assert.ok(a.visited.includes('0u'));
  assert.ok(!a.killed.includes('0u'));
  assert.deepEqual(score([['u', 2], ...rest]).wrong, ['u']);
  assert.ok(!score([['u', 2], ...rest]).killed.includes('0u'));
  for (const input of ['z', 'u u', 'dddddd', 'x'])
    assert.throws(() => score([[input, 0], ...rest]));
  assert.throws(() => score(rest));
});

test('replay preserves the invalid arm without scoring a partial pair', () => {
  const path = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/stopping-report.mjs', import.meta.url)
  );
  const [first, second] = JSON.parse(execFileSync(process.execPath, [path], { encoding: 'utf8' }));
  assert.equal(first.paired, false);
  assert.deepEqual(first.B, { unmeasured: 'invalid probe' });
  assert.deepEqual(first.A.killed, ['0z', '1z', '2z']);
  assert.ok(!('lost' in first));
  assert.equal(second.paired, true);
  for (const arm of [second.A, second.B]) {
    assert.deepEqual(arm.killed, ['0u', '1d', '1u', '1z', '2d', '2z']);
    assert.equal(arm.visited.length, 9);
    assert.deepEqual(arm.wrong, []);
  }
  assert.deepEqual(second.A.ends, ['0u', '1z', '2d', '2z']);
  assert.deepEqual(second.B.ends, ['1d', '1u', '1z']);
  assert.deepEqual(second.missed, ['0d', '0z', '2u']);
  assert.deepEqual(second.gained, []);
  assert.deepEqual(second.lost, []);
});
