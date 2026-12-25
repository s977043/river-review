import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { prompt, report } from '../scripts/experiments/qa-ai/extension.mjs';

test('only the unchecked list changes between arms', () => {
  const hint = ' Unchecked: used,ok,notice,monotone.';
  assert.ok(prompt(true).includes(hint));
  assert.equal(prompt(true).replace(hint, ''), prompt(false));
});
test('invalid additions remain unscored without replacement', () => {
  const plain = [
      ['held', 'ok'],
      ['ok', 'ok'],
    ],
    hinted = [['other', 'ok'], null];
  const rows = report({ plain, hinted });
  assert.deepEqual(
    [...rows.plain, ...rows.hinted],
    [...plain, ...hinted].map((pair) => ({ pair, invalid: true }))
  );
  assert.throws(() => report({ plain, hinted: [] }));
});
test('replay preserves all existing detections and separates budget from prompting', () => {
  const file = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/extension-report.mjs', import.meta.url)
  );
  const { baseline, plain, hinted, sweep } = JSON.parse(
    execFileSync(process.execPath, [file], { encoding: 'utf8' })
  );
  assert.equal(Object.keys(baseline.witnesses).length, 11);
  assert.deepEqual(plain, hinted);
  for (const row of [...plain, ...hinted]) {
    assert.deepEqual(row.pair, ['used', 'notice']);
    assert.deepEqual(row.gained, ['dropNotice', 'doubleNotice']);
    assert.deepEqual(row.missed, ['emptyOk', 'busyOk']);
  }
  assert.equal(new Set(sweep.map((row) => row.pair.join(','))).size, 6);
  assert.deepEqual(
    sweep.map((row) => row.missed.length),
    [2, 2, 4, 0, 2, 2]
  );
  assert.deepEqual(sweep.find((row) => !row.missed.length).pair, ['ok', 'notice']);
  for (const row of [...plain, ...hinted, ...sweep]) {
    assert.deepEqual(row.selection, [...baseline.selection, ...row.pair]);
    assert.deepEqual(row.lost, []);
  }
});
