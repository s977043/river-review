import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import answers from '../scripts/experiments/qa-ai/discovery-responses.json' with { type: 'json' };
import {
  words,
  faults,
  reference,
  simulate,
  evaluate,
  validate,
} from '../scripts/experiments/qa-ai/discovery.mjs';

test('all streams match the token oracle and distinguish the ten mutations', () => {
  assert.equal(new Set(words).size, 121);
  for (const w of words) assert.deepEqual(simulate(w), reference(w));
  assert.equal(
    new Set([null, ...faults].map((f) => JSON.stringify(words.map((w) => simulate(w, f))))).size,
    11
  );
});
test('frozen observations and model detect the same faults; post hoc choices stay separate', () => {
  const file = fileURLToPath(
    new URL('../scripts/experiments/qa-ai/discovery-report.mjs', import.meta.url)
  );
  const { trials, postHoc } = JSON.parse(
    execFileSync(process.execPath, [file], { encoding: 'utf8' })
  );
  assert.equal(trials.length, 3);
  for (const { validStates, modelErrors, result } of trials) {
    assert.ok(validStates);
    assert.equal(modelErrors, 0);
    assert.deepEqual(
      Object.values(result).map((r) => r.detected),
      [3, 5, 8, 8, 8, 10]
    );
    assert.deepEqual(result.selected, result.model);
    assert.deepEqual(result.combined, result.model);
    assert.deepEqual(
      faults.filter((id) => !(id in result.combined.witnesses)),
      ['emptyOk', 'busyOk']
    );
    assert.equal(result.full.witnesses.emptyOk, 'c');
    assert.equal(result.full.witnesses.busyOk, 'hhh');
  }
  assert.equal(postHoc.length, 6);
  assert.deepEqual(
    postHoc.filter((r) => r.combined === 10),
    [{ observe: [1, 3], selected: 9, combined: 10 }]
  );
});
test('a bad invariant or transition cannot earn credit through false positives', () => {
  const bad = evaluate({ ...answers[0], constant: 1 }).result;
  assert.equal(bad.invariant.detected, null);
  assert.equal(bad.combined.detected, null);
  assert.equal(bad.model.detected, 8);
  const model = structuredClone(answers[0]);
  model.rows[0][3] = 0;
  const { result, modelErrors } = evaluate(model);
  assert.ok(modelErrors > 0);
  assert.equal(result.model.detected, null);
  assert.equal(result.selected.detected, 8);
});
test('malformed hypotheses fail before execution', () => {
  for (const patch of [
    { observe: [1, 1] },
    { weights: [0, 0, 0] },
    { rows: [[2, 0, 0, 1, 0, 0]] },
    { observe: [1, 4] },
    { constant: '2' },
  ]) {
    assert.throws(() => validate({ ...answers[0], ...patch }));
  }
});

test('each saved model covers all 18 edges, including the exhausted state beyond the scoring horizon', () => {
  const prefixes = new Map();
  for (const word of words) {
    const state = reference(word).trace.at(-1)?.slice(0, 3) ?? [2, 0, 0];
    if (!prefixes.has(state.join())) prefixes.set(state.join(), word);
  }
  assert.equal(prefixes.size, 6);
  for (const { rows } of answers) {
    for (const row of rows) {
      const prefix = prefixes.get(row.slice(0, 3).join());
      assert.notEqual(prefix, undefined);
      for (const [i, event] of [...'hcr'].entries()) {
        const expected = reference(prefix + event)
          .trace.at(-1)
          .slice(0, 3);
        assert.deepEqual(rows[row[3 + i]].slice(0, 3), expected);
      }
    }
  }
});
